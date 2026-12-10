# Visual Learn

The frontend is React + Vite. Its backend uses Node.js, Express, and the existing MySQL database.

## Requirements

- Node.js 20.19+ (or 22.12+)
- MySQL with the `visual_learning` database

Create the database and tables if they do not already exist:

```powershell
mysql -u root -p < database.sql
```

Copy `.env.example` to `.env` and set your MySQL credentials. Before deploying, replace `SESSION_SECRET` with a random value of at least 32 characters. For local development, the server can start without this value and will use a development-only secret.

On Windows, create the local environment file and edit it with your actual MySQL username and password:

```powershell
Copy-Item .env.example .env
notepad .env
```

The database connection does not assume that MySQL's `root` account has an empty password. Update `DB_USER` and `DB_PASSWORD` to match your local MySQL setup, then restart the server. Check the connection at `http://localhost:3001/api/health`; it should return `{"status":"ok","database":"connected"}`.

## Configure the AI tutor

Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey), then put it in `.env` as `GEMINI_API_KEY`. Keep the key on the server; do not put it in React code or commit `.env`. The model defaults to `gemini-2.5-flash` and can be changed with `GEMINI_MODEL`.

Open any lesson from Courses and choose **Ask AI tutor**. The tutor uses the lesson text, class, subject, and question as context. Requests are limited to 10 per IP address every 15 minutes. If no key is configured, the chat shows a setup message instead of failing silently.

## Run frontend and backend

```powershell
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api` requests to the Express API at `http://localhost:3001`. `npm run dev` starts both processes. The MySQL server must be running for health checks, login, registration, and purchases.

The session table is created automatically. New account passwords are stored as bcrypt hashes. Existing plaintext passwords are upgraded to bcrypt after a successful login.

## Deploy the frontend to Netlify

`netlify.toml` configures Netlify to run `npm run build` and publish `dist/`. The `public/_redirects` rule supports React routes such as `/courses` and `/lesson` on refresh. Netlify hosts the static frontend only; deploy the Express API and MySQL database separately before expecting login, purchases, or AI requests to work in production.

## Verify and build

```powershell
npm test
npm run build
```

For production, build the React app, set `NODE_ENV=production` and a secure `SESSION_SECRET`, then run `npm start`. Express serves the built app and API from the same origin. Authentication and purchases are handled by Node.js; the PHP handlers have been removed.
