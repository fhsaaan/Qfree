# qFREE - Project Structure & Architecture

This document outlines the detailed architecture and directory structure of the **qFREE** Quantum Computing Learning Platform.

## 📁 Directory Structure

```text
qFREE/
├── backend/                   # FastAPI backend server
│   ├── app/                   # Main application code
│   │   ├── api/               # API routes and endpoints
│   │   ├── core/              # Core configuration and security
│   │   ├── models/            # SQLAlchemy database models
│   │   └── services/          # Business logic (e.g., simulation engine)
│   ├── tests/                 # Backend test suite
│   ├── alembic/               # Database migration scripts
│   ├── requirements.txt       # Python dependencies
│   └── Dockerfile             # Container configuration for backend
│
├── frontend/                  # Next.js frontend application
│   ├── public/                # Static assets (images, fonts, etc.)
│   ├── src/
│   │   ├── app/               # Next.js App Router structure
│   │   │   ├── auth/          # Login and registration pages
│   │   │   ├── dashboard/     # Gamified learning dashboard and nested routes
│   │   │   │   ├── challenges/# Daily & Weekly challenges
│   │   │   │   ├── lab/       # Quantum Circuit IDE
│   │   │   │   ├── learn/     # MDX Curriculum modules
│   │   │   │   ├── saved/     # Saved circuits
│   │   │   │   ├── settings/  # User profile and settings
│   │   │   │   └── tutor/     # Quantum AI Tutor interface
│   │   │   └── page.tsx       # Landing page
│   │   ├── components/        # Reusable React components
│   │   │   ├── ai/            # AI Tutor specific components
│   │   │   ├── content/       # Curriculum rendering (MDX parser)
│   │   │   ├── lab/           # Circuit Builder components (dnd-kit)
│   │   │   └── ui/            # shadcn/ui generic components
│   │   ├── lib/               # Utility functions
│   │   └── store/             # Zustand global state (user, circuits)
│   ├── package.json           # Node dependencies
│   ├── tailwind.config.ts     # Tailwind CSS configuration
│   └── next.config.mjs        # Next.js configuration
│
├── docs/                      # Additional documentation
│   └── threat_model.md        # Security threat modeling
│
├── quantum_computing_curriculum.md # Master raw copy of the curriculum content
├── README.md                  # High-level overview and run instructions
├── docker-compose.yml         # Local development docker compose setup
└── docker-compose.prod.yml    # Production docker compose setup
```

## 🏗️ Architecture Overview

qFREE is built on a modern **Client-Server Architecture**:

### 1. Frontend (Next.js 14)
- **Framework**: Uses the Next.js App Router for dynamic routing and SSR.
- **Styling**: Tailwind CSS combined with framer-motion for smooth UI animations.
- **State Management**: Uses `zustand` to manage the Circuit IDE state across the dashboard and persist user progress/streaks locally.
- **Content Rendering**: MDX components dynamically render the `quantum_computing_curriculum.md` files (split into individual modules) with KaTeX for mathematical equations.

### 2. Backend (FastAPI)
- **Framework**: Asynchronous Python API built with FastAPI.
- **Execution Engine**: Circuits designed on the frontend are sent here as AST (Abstract Syntax Trees) and executed via Qiskit, Cirq, or PennyLane.
- **Database**: PostgreSQL manages user data and saved circuits, modeled through SQLAlchemy.

### 3. Simulation & Task Queues
- **Celery & Redis**: Because quantum simulation is CPU-intensive, long-running simulations (e.g., VQE, QAOA) are offloaded to Celery workers using Redis as the message broker.

### 4. Containerization
- **Docker**: The entire stack is containerized. `docker-compose.yml` handles orchestration between the Next.js frontend, FastAPI backend, PostgreSQL database, and Redis broker.
