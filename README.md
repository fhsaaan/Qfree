# qFREE — Quantum Computing Learning Platform

Interactive web platform for learning quantum computing fundamentals, designing and simulating quantum circuits across multiple backends (`Qiskit`, `Cirq`, `PennyLane`), completing graded quantum challenges, and tracking learner progress.

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Zustand, React Three Fiber, KaTeX, Lucide icons
- **Backend:** FastAPI, SQLAlchemy 2.0, Alembic, Qiskit + Qiskit Aer, Cirq, PennyLane, Celery, Redis
- **Database:** PostgreSQL (`pgvector/pgvector:pg16` in Docker) with a zero-config local SQLite fallback (`backend/qfree.db`) for local development outside Docker

---

## Option 1: Run Locally Without Docker (Recommended for Development)

You will run the **backend** on port `8000` and the **frontend** on port `3000` in two separate terminals.

### Prerequisites
- **Python 3.11+** (tested up to Python 3.13)
- **Node.js 20+** and **npm**

### 1. Start the Backend (`http://localhost:8000`)

When `DATABASE_URL` and `POSTGRES_SERVER` are unset, the backend automatically uses a local SQLite database at `backend/qfree.db`.

**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m alembic upgrade head
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m alembic upgrade head
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

> **Note:** If you create a `.env` file from [`.env.example`](.env.example), make sure `POSTGRES_SERVER` and `DATABASE_URL` match your running PostgreSQL instance—or comment them out to keep using local SQLite (`backend/qfree.db`).

### 2. Start the Frontend (`http://localhost:3000`)

Open a second terminal from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Or run a production build locally:

```bash
cd frontend
npm install
npm run build
npm run start
```

> Set `NEXT_PUBLIC_API_URL` before running `npm run build` (or in `frontend/.env.local`) if your backend is hosted at a URL other than `http://localhost:8000`.

### 3. Open the App
- **Web App:** `http://localhost:3000` (landing `/`, workspace `/dashboard`, standalone lab `/lab`)
- **Backend API Docs (Swagger):** `http://localhost:8000/docs`
- **Backend Health Check:** `http://localhost:8000/health`

Guest learners can explore the curriculum (`/dashboard/learn`), Circuit Lab (`/lab` and `/dashboard/lab`), and Challenges (`/dashboard/challenges`) immediately without registering; progress and circuits persist locally in the browser and sync with an account once signed in.

---

## Option 2: Run Full Stack with Docker Compose

Includes PostgreSQL (`pgvector`), Redis, FastAPI backend, Celery worker, and Next.js frontend.

### Prerequisites
- **Docker** and **Docker Compose**

### Development Stack
```bash
docker compose up --build
```

### Production Stack
1. Copy `.env.example` to `.env` and set a strong `SECRET_KEY` (required when `ENV=production`; must be at least 16 characters and not the default dev key).
2. Configure `CORS_ORIGINS` and `NEXT_PUBLIC_API_URL` for your domain/host if not running on `localhost`.
3. Start the stack:
```bash
docker compose -f docker-compose.prod.yml up --build -d
```

---

## Running Tests & Quality Checks

### Backend (`backend/`)
```bash
cd backend
python -m pytest -v
```

### Frontend (`frontend/`)
```bash
cd frontend
npm run lint
npx tsc --noEmit
npm run build
```

---

## Project Structure

- `frontend/` — Next.js App Router web application (`src/app`, `src/components`, `src/store`, `src/lib`)
- `backend/` — FastAPI server, Alembic migrations, quantum adapters, challenge graders, and pytest suite
- `content/` — Curriculum Markdown lessons (`m00`–`m15`, 91 lessons total)
- `docs/` — UI/UX inventory and platform documentation
- `infra/` — Infrastructure configuration
