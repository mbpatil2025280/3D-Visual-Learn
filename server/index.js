import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import session from 'express-session';
import MySQLStoreFactory from 'express-mysql-session';
import mysql from 'mysql2';
import { buildTutorPrompt, extractLessonText, findLesson } from './ai.js';
import { getCourseGrade, hashPassword, verifyPassword } from './auth.js';

dotenv.config();

const app = express();
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(await readFile(path.join(projectRoot, 'src', 'catalog.json'), 'utf8'));
const port = Number(process.env.PORT || 3001);
const isProduction = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET;

if (isProduction && (!sessionSecret || sessionSecret.length < 32)) {
  throw new Error('Set SESSION_SECRET to a random value of at least 32 characters in production.');
}

if (!sessionSecret) {
  console.warn('Using a development-only session secret. Set SESSION_SECRET before deployment.');
}

const databasePool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'visual_learning',
  waitForConnections: true,
  connectionLimit: 10,
});
const database = databasePool.promise();
const databaseErrorCodes = new Set([
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_NO_SUCH_TABLE',
  'ECONNREFUSED',
  'ENOTFOUND',
  'PROTOCOL_CONNECTION_LOST',
]);
const MySQLStore = MySQLStoreFactory(session);
const sessionStore = new MySQLStore({}, databasePool);
const sessionMiddleware = session({
  name: 'visuallearn.sid',
  secret: sessionSecret || 'visual-learn-development-secret-do-not-deploy',
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge: 24 * 60 * 60 * 1000,
  },
});

app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', async (_request, response, next) => {
  try {
    await database.query('SELECT 1');
    response.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    next(error);
  }
});

const aiAskLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many questions. Please try again in a few minutes.' },
});

app.post('/api/ai/ask', aiAskLimit, async (request, response, next) => {
  const body = request.body && typeof request.body === 'object' ? request.body : {};
  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question || question.length > 1000) {
    response.status(400).json({ message: 'Enter a question of 1–1000 characters.' });
    return;
  }

  const lessonContext = findLesson(catalog, body.lessonPath);
  if (!lessonContext) {
    response.status(400).json({ message: 'Choose a lesson from the course library first.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    response.status(503).json({ message: 'AI tutor is not configured. Add GEMINI_API_KEY to .env and restart the server.' });
    return;
  }

  try {
    const lessonFile = path.join(projectRoot, lessonContext.grade.path, lessonContext.lesson.path);
    const lessonText = extractLessonText(await readFile(lessonFile, 'utf8'));
    const prompt = buildTutorPrompt({
      gradeTitle: lessonContext.grade.title,
      subjectName: lessonContext.subject.name,
      lessonTitle: lessonContext.lesson.title,
      lessonText,
      question,
    });
    const providerResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-2.5-flash'}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: 'You are Visual Learn, a safe and encouraging school tutor.' }],
          },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
        }),
        signal: AbortSignal.timeout(30000),
      },
    );

    if (!providerResponse.ok) {
      console.error(`Gemini request failed with status ${providerResponse.status}.`);
      response.status(providerResponse.status === 429 ? 429 : 502).json({
        message: providerResponse.status === 429
          ? 'The AI tutor is busy. Please try again shortly.'
          : 'The AI tutor could not answer right now. Check your Gemini API settings and try again.',
      });
      return;
    }

    const result = await providerResponse.json();
    const answer = result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim();

    if (!answer) {
      response.status(502).json({ message: 'The AI tutor returned an empty answer. Please try again.' });
      return;
    }

    response.json({ answer });
  } catch (error) {
    if (error.name === 'TimeoutError') {
      response.status(504).json({ message: 'The AI tutor took too long to respond. Please try again.' });
      return;
    }
    if (error instanceof TypeError) {
      response.status(502).json({ message: 'Could not connect to the AI tutor. Check your internet connection and try again.' });
      return;
    }
    next(error);
  }
});

app.use(sessionMiddleware);

app.post('/api/auth/register', async (request, response, next) => {
  const email = typeof request.body.email === 'string' ? request.body.email.trim().toLowerCase() : '';
  const password = typeof request.body.password === 'string' ? request.body.password : '';
  const confirmation = typeof request.body.confirm_password === 'string' ? request.body.confirm_password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 72) {
    response.redirect(303, '/register?error=server');
    return;
  }

  if (password !== confirmation) {
    response.redirect(303, '/register?error=password');
    return;
  }

  try {
    await database.execute(
      'INSERT INTO users (email, password) VALUES (?, ?)',
      [email, await hashPassword(password)],
    );
    response.redirect(303, '/login?registered=1');
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      response.redirect(303, '/login?error=exists');
      return;
    }
    next(error);
  }
});

app.post('/api/auth/login', async (request, response, next) => {
  const email = typeof request.body.email === 'string' ? request.body.email.trim().toLowerCase() : '';
  const password = typeof request.body.password === 'string' ? request.body.password : '';

  try {
    const [rows] = await database.execute(
      'SELECT id, email, password FROM users WHERE email = ? LIMIT 1',
      [email],
    );
    const user = rows[0];

    if (!user || !(await verifyPassword(password, user.password))) {
      response.redirect(303, '/login?error=1');
      return;
    }

    if (!user.password.startsWith('$2')) {
      await database.execute('UPDATE users SET password = ? WHERE id = ?', [
        await hashPassword(password),
        user.id,
      ]);
    }

    request.session.user = { id: user.id, email: user.email };
    response.redirect(303, '/courses');
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/logout', (request, response, next) => {
  request.session.destroy((error) => {
    if (error) {
      next(error);
      return;
    }
    response.clearCookie('visuallearn.sid');
    response.redirect(303, '/');
  });
});

app.get('/api/purchases', async (request, response, next) => {
  if (!request.session.user) {
    response.redirect(303, '/login?error=auth');
    return;
  }

  const course = typeof request.query.course === 'string' ? request.query.course : '';
  const grade = getCourseGrade(course);
  if (!grade) {
    response.redirect(303, '/courses?error=purchase');
    return;
  }

  try {
    await database.execute(
      'INSERT INTO purchases (user_id, course) VALUES (?, ?)',
      [request.session.user.id, course],
    );
    response.redirect(303, `/standards/${grade}?purchase=success`);
  } catch (error) {
    next(error);
  }
});

const distDirectory = path.join(projectRoot, 'dist');

if (isProduction) {
  app.use(express.static(distDirectory));
  app.use((request, response, next) => {
    if (request.method !== 'GET' || !request.accepts('html')) {
      next();
      return;
    }
    response.sendFile(path.join(distDirectory, 'index.html'));
  });
}

app.use((error, _request, response, next) => {
  console.error(error);
  if (response.headersSent) {
    next(error);
    return;
  }

  if (_request.path === '/api/ai/ask') {
    if (error.status === 400 || error.type === 'entity.parse.failed') {
      response.status(400).json({ message: 'Send a valid question as JSON and try again.' });
      return;
    }
    response.status(500).json({ message: 'The AI tutor could not load this lesson. Please try again.' });
    return;
  }

  if (databaseErrorCodes.has(error.code)) {
    if (_request.path === '/api/health') {
      response.status(503).json({
        status: 'error',
        database: 'unavailable',
        message: 'Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME in your .env file.',
      });
      return;
    }

    if (_request.path === '/api/auth/login' || _request.path === '/api/auth/register') {
      response.redirect(303, `${_request.path.endsWith('register') ? '/register' : '/login'}?error=database`);
      return;
    }

    if (_request.path === '/api/purchases') {
      response.redirect(303, '/courses?error=database');
      return;
    }

    response.status(503).send('Database unavailable. Check the DB_* settings in your .env file.');
    return;
  }

  response.status(500).send('The server could not complete the request.');
});

const server = app.listen(port, () => {
  console.log(`Visual Learn API listening on http://localhost:${port}`);
});

function closeServer() {
  server.close(() => {
    sessionStore.close();
    databasePool.end();
  });
}

process.on('SIGINT', closeServer);
process.on('SIGTERM', closeServer);
