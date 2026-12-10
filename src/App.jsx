import { createContext, useContext, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router-dom';
import catalog from './catalog.json';

const icons = ['◉', '⌁', '△', '◇', '✳', '⊙', '⌘', '◌'];
const byGrade = new Map(catalog.map((grade) => [String(grade.number), grade]));
const ThemeContext = createContext({ theme: 'light', setTheme: () => {} });

function ThemeToggle() {
  const { theme, setTheme } = useContext(ThemeContext);
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={() => setTheme(nextTheme)}
      aria-label={`Switch to ${nextTheme} theme`}
      aria-pressed={theme === 'dark'}
    >
      <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
      <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
    </button>
  );
}

function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="Visual Learn home">
        <span className="brand-mark">v</span>
        <span>visual<span className="brand-light">learn</span></span>
      </Link>
      <nav className="header-nav" aria-label="Main navigation">
        <Link to="/courses">Courses</Link>
        <ThemeToggle />
        <Link className="nav-login" to="/login">Log in <span aria-hidden="true">↗</span></Link>
      </nav>
    </header>
  );
}

function GradeCard({ grade, compact = false }) {
  return (
    <article className={`grade-card${compact ? ' grade-card-compact' : ''}`}>
      <div className="grade-card-top"><span className="grade-icon">{icons[(grade.number - 5) % icons.length]}</span><Link className="grade-arrow" to={`/standards/${grade.number}`} aria-label={`Explore ${grade.title}`}>↗</Link></div>
      <h3><Link to={`/standards/${grade.number}`}>{grade.title}</Link></h3>
      <p>{grade.description}</p>
      <div className="grade-card-bottom"><span>{grade.subjects.reduce((sum, subject) => sum + subject.lessons.length, 0)} lessons</span><a href={`/api/purchases?course=${grade.number}th_standard`}>Subscribe · ₹{grade.price}<small> / year</small></a></div>
    </article>
  );
}

function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="home-hero">
          <div className="hero-copy">
            <p className="eyebrow"><span className="status-dot" /> VISUAL LEARNING, MADE HUMAN</p>
            <h1>Make the difficult <em>visible.</em></h1>
            <p className="hero-description">Explore science, maths and the world around you through lessons that turn big ideas into things you can see.</p>
            <div className="hero-actions"><Link className="button button-dark" to="/courses">Explore courses <span aria-hidden="true">↗</span></Link><Link className="text-link" to="/login">I have an account</Link></div>
            <div className="hero-note"><span>05 — 12</span><span>Standards covered</span><span className="note-rule" /><span>One idea at a time</span></div>
          </div>
          <div className="hero-visual">
            <img src="https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=85" alt="Colorful molecular model in a science laboratory" />
            <div className="visual-caption"><span className="caption-index">01 / 08</span><span>Curiosity is a good place to start.</span></div>
            <div className="visual-stamp"><span>SEE IT</span><span>THINK IT</span><span>KNOW IT</span></div>
          </div>
        </section>
        <section className="home-courses" aria-labelledby="course-heading">
          <div className="section-heading"><div><p className="eyebrow">YOUR NEXT DISCOVERY</p><h2 id="course-heading">Choose your standard</h2></div><Link to="/courses" className="text-link">All courses <span aria-hidden="true">↗</span></Link></div>
          <div className="grade-grid home-grade-grid">{catalog.slice(0, 4).map((grade) => <GradeCard key={grade.number} grade={grade} compact />)}</div>
        </section>
      </main>
      <footer className="site-footer"><span>VISUAL LEARN</span><span>Learn by seeing. Understand by doing.</span></footer>
    </>
  );
}

function AuthPage({ register = false }) {
  const [params] = useSearchParams();
  const error = params.get('error');
  const notice = params.get('registered') ? 'Account created. Log in to continue.' : error === '1' ? 'Those details did not match. Please try again.' : error === 'exists' ? 'That email is already registered. Please log in.' : error === 'password' ? 'Passwords do not match. Please try again.' : error === 'auth' ? 'Log in before subscribing to a course.' : error === 'database' ? 'Database unavailable. Check the DB_* settings in your .env file, then restart the server.' : error === 'server' ? 'We could not complete that request. Please try again.' : '';

  return (
    <>
      <SiteHeader />
      <main className="auth-layout">
        <section className="auth-intro"><p className="eyebrow">A CLEARER WAY TO LEARN</p><h1>{register ? 'Start with a little curiosity.' : 'Good to see you again.'}</h1><p>{register ? 'Create your account and find the next idea worth exploring.' : 'Pick up where you left off and keep moving through your courses.'}</p><Link className="text-link" to="/">Back to home <span aria-hidden="true">↗</span></Link></section>
        <section className="auth-panel">
          <div className="auth-panel-heading"><span className="auth-mark">{register ? '+' : '↗'}</span><div><p className="eyebrow">YOUR LEARNING SPACE</p><h2>{register ? 'Create account' : 'Log in'}</h2></div></div>
          {notice && <p className="form-notice" role="status">{notice}</p>}
          <form action={register ? '/api/auth/register' : '/api/auth/login'} method="POST" className="auth-form">
            <label>Email address<input type="email" name="email" placeholder="you@example.com" autoComplete="email" required /></label>
            <label>Password<input type="password" name="password" placeholder={register ? 'Create a password' : 'Enter your password'} autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} maxLength={72} required /></label>
            {register && <label>Confirm password<input type="password" name="confirm_password" placeholder="Enter it once more" autoComplete="new-password" required /></label>}
            <button className="button button-dark auth-submit" type="submit">{register ? 'Create account' : 'Log in'} <span aria-hidden="true">↗</span></button>
          </form>
          <p className="auth-switch">{register ? 'Already have an account?' : 'New to Visual Learn?'} <Link to={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create an account'}</Link></p>
        </section>
      </main>
    </>
  );
}

function DashboardPage() {
  const totalLessons = catalog.reduce((sum, grade) => sum + grade.subjects.reduce((count, subject) => count + subject.lessons.length, 0), 0);
  return (
    <>
      <SiteHeader />
      <main className="dashboard-main">
        <section className="dashboard-heading"><div><p className="eyebrow">YOUR LEARNING LIBRARY</p><h1>Where will curiosity take you?</h1><p>Choose your standard to explore its subjects and lessons.</p></div><div className="library-count"><strong>{totalLessons}</strong><span>lessons to explore</span></div></section>
        <section className="grade-grid dashboard-grade-grid" aria-label="Available standards">{catalog.map((grade) => <GradeCard key={grade.number} grade={grade} />)}</section>
      </main>
      <footer className="site-footer"><span>VISUAL LEARN</span><Link to="/">Back to home</Link></footer>
    </>
  );
}

function StandardPage() {
  const { grade: gradeNumber } = useParams();
  const grade = byGrade.get(gradeNumber);
  const [query, setQuery] = useState('');
  if (!grade) return <Navigate to="/courses" replace />;
  const normalizedQuery = query.trim().toLowerCase();
  const subjects = grade.subjects.map((subject) => ({ ...subject, lessons: subject.lessons.filter((lesson) => `${lesson.title} ${subject.name}`.toLowerCase().includes(normalizedQuery)) })).filter((subject) => subject.lessons.length > 0);

  return (
    <>
      <SiteHeader />
      <main className="standard-main">
        <div className="breadcrumbs"><Link to="/courses">Courses</Link><span>/</span><span>{grade.title}</span></div>
        <section className="standard-heading"><div><p className="eyebrow">{grade.description.toUpperCase()}</p><h1>{grade.title}</h1><p>Choose a subject or jump straight into a lesson.</p></div><div className="standard-meta"><strong>{grade.subjects.length}</strong><span>subjects</span><i /><strong>{grade.subjects.reduce((sum, subject) => sum + subject.lessons.length, 0)}</strong><span>lessons</span></div></section>
        <label className="search-field"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Find a lesson or subject" aria-label="Find a lesson or subject" /></label>
        {subjects.length ? subjects.map((subject) => <section className="subject-section" key={subject.name}><div className="subject-title"><h2>{subject.name}</h2><span>{subject.lessons.length.toString().padStart(2, '0')}</span></div><div className="lesson-grid">{subject.lessons.map((lesson, index) => <Link className="lesson-link" key={lesson.path} to={`/lesson?file=${encodeURIComponent(`${grade.path}/${lesson.path}`)}`}><span className="lesson-number">{String(index + 1).padStart(2, '0')}</span><span className="lesson-name">{lesson.title}</span><span className="lesson-open" aria-hidden="true">↗</span></Link>)}</div></section>) : <p className="empty-state">No lessons match “{query}”. Try another search.</p>}
      </main>
      <footer className="site-footer"><span>VISUAL LEARN</span><Link to="/courses">All courses</Link></footer>
    </>
  );
}

function AiTutor({ lessonPath }) {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submitQuestion(event) {
    event.preventDefault();
    const submittedQuestion = question.trim();
    if (!submittedQuestion || loading) return;

    setQuestion('');
    setError('');
    setMessages((current) => [...current, { role: 'student', text: submittedQuestion }]);
    setLoading(true);

    try {
      const response = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonPath, question: submittedQuestion }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'The AI tutor could not answer. Please try again.');
      }

      setMessages((current) => [...current, { role: 'tutor', text: result.answer }]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not reach the AI tutor.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <aside className="ai-tutor">
      {isOpen ? (
        <section className="ai-tutor-panel" aria-label="AI lesson tutor">
          <header className="ai-tutor-header">
            <div><p className="eyebrow">YOUR LESSON COMPANION</p><h2>Ask the AI tutor</h2></div>
            <button type="button" className="ai-tutor-close" onClick={() => setIsOpen(false)} aria-label="Close AI tutor">×</button>
          </header>
          <div className="ai-tutor-messages" aria-live="polite">
            {!messages.length && <p className="ai-tutor-welcome">Ask a question about this lesson. The tutor can explain it in simple language.</p>}
            {messages.map((message, index) => <p className={`ai-message ai-message-${message.role}`} key={`${message.role}-${index}`}>{message.text}</p>)}
            {loading && <p className="ai-tutor-status" role="status">Thinking…</p>}
          </div>
          {error && <p className="ai-tutor-error" role="alert">{error}</p>}
          <form className="ai-tutor-form" onSubmit={submitQuestion}>
            <label className="visually-hidden" htmlFor="ai-tutor-question">Your question</label>
            <textarea id="ai-tutor-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about this lesson…" maxLength={1000} rows={2} required />
            <button className="button button-dark" type="submit" disabled={loading || !question.trim()}>{loading ? '…' : 'Ask'} <span aria-hidden="true">↗</span></button>
          </form>
          <p className="ai-tutor-footnote">AI can make mistakes. Check important facts with your lesson.</p>
        </section>
      ) : (
        <button className="ai-tutor-trigger" type="button" onClick={() => setIsOpen(true)} aria-expanded="false">
          <span aria-hidden="true">✦</span> Ask AI tutor
        </button>
      )}
    </aside>
  );
}

function LessonPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const requestedFile = params.get('file') || '';
  const isSafeLesson = /^\d+(st|nd|rd|th) standard\//i.test(requestedFile) && !requestedFile.includes('..') && !requestedFile.includes('\\');
  const file = isSafeLesson ? requestedFile : '';
  const gradeNumber = file.match(/^(\d+)/)?.[1];
  const grade = gradeNumber ? byGrade.get(gradeNumber) : null;
  const title = file.split('/').at(-1)?.replace(/\.html$/i, '').replace(/[_-]+/g, ' ') || 'Lesson';
  const src = file ? `/${file.split('/').map(encodeURIComponent).join('/')}` : '';

  useEffect(() => {
    document.title = file ? `${title} | Visual Learn` : 'Lesson not found | Visual Learn';
  }, [file, location.key, title]);

  return (
    <div className="lesson-page">
      <header className="lesson-toolbar"><Link to="/" className="brand"><span className="brand-mark">v</span><span>visual<span className="brand-light">learn</span></span></Link><div className="lesson-toolbar-title"><span>{grade?.title || 'Lesson'}</span><strong>{title}</strong></div><ThemeToggle />{grade ? <Link className="back-course" to={`/standards/${grade.number}`}>All lessons <span aria-hidden="true">↗</span></Link> : <Link className="back-course" to="/courses">Courses <span aria-hidden="true">↗</span></Link>}</header>
      {file ? <iframe className="lesson-frame" src={src} title={title} allow="fullscreen; autoplay; clipboard-read; clipboard-write" /> : <main className="lesson-missing"><p className="eyebrow">LESSON NOT FOUND</p><h1>Choose a course to continue.</h1><Link className="button button-dark" to="/courses">Browse courses <span aria-hidden="true">↗</span></Link></main>}
      {file && <AiTutor key={file} lessonPath={file} />}
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const [theme, setTheme] = useState(() => localStorage.getItem('visual-learn-theme') === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('visual-learn-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!location.pathname.startsWith('/lesson')) document.title = 'Visual Learn | See it. Understand it.';
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <Routes><Route path="/" element={<HomePage />} /><Route path="/login" element={<AuthPage />} /><Route path="/register" element={<AuthPage register />} /><Route path="/courses" element={<DashboardPage />} /><Route path="/dashboard" element={<DashboardPage />} /><Route path="/standards/:grade" element={<StandardPage />} /><Route path="/lesson" element={<LessonPage />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>
    </ThemeContext.Provider>
  );
}