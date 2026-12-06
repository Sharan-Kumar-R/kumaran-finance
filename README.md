# Kumaran Finance

Lending tracker (monthly interest / vatti) + family debt tracker (home, education, vehicle loans). English / தமிழ் toggle. Works on phone and desktop.

```
backend/   FastAPI + SQLModel + SQLite   (app/routers, app/services, tests)
frontend/  React + TypeScript + Vite + Tailwind + shadcn/ui
```

## How the money logic works

**Loans (monthly interest / vatti).** Rate is a percentage per month (2% per month = 24% per year). Interest is counted every month from the date given, on the principal balance at the start of that month. Interest payments fill the oldest unpaid month first.

**Extra payments.** If a borrower pays more than the interest owed (all due months + the running month), tick "Use the extra amount to reduce principal": interest is cleared first, the rest reduces principal, and interest from the next month is on the lower balance. Use the "Principal" tab for a pure principal repayment.

**Advance interest.** Tick it when giving the loan and the first month's interest is recorded as already received (hand over principal − 1 month interest).

**Pro-note alert.** A pro-note is time-barred 3 years after its date. The dashboard warns 90 days before. Update the pro-note date on the loan when you get it renewed.

**Our debts.** Standard bank EMI (reducing balance). EMIs dated on or before today are treated as paid (auto-debit). Part-payments reduce the balance and shorten the tenure. For education loans set "First EMI date" after the course: simple interest for the moratorium is added to the loan when EMIs start.

## Run it

Backend (first time `uv sync`):

```
cd backend
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Frontend (first time `npm install`):

```
cd frontend
npm run dev
```

Open http://localhost:5180

### Use on phone

Phone and PC on the same Wi-Fi. Find the PC's IP (`ipconfig` → Wi-Fi IPv4, e.g. 192.168.31.167) and open `http://<that-ip>:5180` on the phone. On Android/iPhone use "Add to Home screen" for an app icon. If it does not open, allow Node.js / Python through Windows Firewall (Private network).

### Single-port mode (no dev server)

```
cd frontend && npm run build
cd ../backend && uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Then open `http://<pc-ip>:8000` — FastAPI serves the built app.

## Data

Stored in `backend/data/finance.db` (SQLite). Back this file up (copy it to Google Drive / pen drive) regularly.

Demo data (separate file, does not touch the real one):

```
cd backend
$env:KF_DB_PATH="$PWD\data\demo.db"; uv run python -m scripts.seed_demo
$env:KF_DB_PATH="$PWD\data\demo.db"; uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## Tests

```
cd backend && uv run pytest
cd frontend && npm run build
```

## Login

Login is switched on when `APP_USERS` is set (and always on Vercel). Users and secrets live only in environment variables, never in code:

| Variable | Purpose |
|---|---|
| `APP_USERS` | comma-separated `username:hash` pairs. Make an entry with `cd backend && uv run python -m scripts.hash_password <name>` |
| `APP_SECRET` | long random string that signs the login JWTs (changing it logs everyone out) |
| `DATABASE_URL` | Postgres connection string (Neon). Without it the app uses local SQLite |

- Passwords are stored only as PBKDF2-SHA256 hashes (600,000 rounds, random salt).
- A login returns a standard JWT (HS256, `sub`/`iat`/`exp`/`iss` claims) that lasts 30 days on that phone.
- Changing a user's password invalidates that user's existing logins.
- 5 wrong tries for the same name from the same address lock that pair out for 15 minutes.

## Deploy (Vercel + Neon)

- `vercel.json` builds `frontend/` as static files and serves `backend/` through `api/index.py` as a Python function.
- Data lives in Neon Postgres (`DATABASE_URL`); tables are created on first request.
- Python dependencies for Vercel are in the root `requirements.txt`.

## Install on phone

Open the site in Chrome (Android) → menu → **Add to Home screen / Install app**.
On iPhone open it in Safari → Share → **Add to Home Screen**. It then opens full-screen like an app.
