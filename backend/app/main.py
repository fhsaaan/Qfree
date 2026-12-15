from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.api.auth import router as auth_router
from app.api.routes import router as simulation_router
from app.api.tutor import router as tutor_router
from app.core.config import settings
from app.database import Base, SessionLocal, engine
from app.models import progress as _progress_models  # noqa: F401
from app.models import user as _user_models  # noqa: F401


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.validate_production()
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="qFREE API", version="0.2.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(simulation_router, prefix="/api")
app.include_router(auth_router, prefix="/api/auth", tags=["auth"])
app.include_router(tutor_router, prefix="/api", tags=["tutor"])


def _health_payload():
    db_ok = True
    try:
        with SessionLocal() as db:
            db.execute(text("SELECT 1"))
    except Exception:
        db_ok = False
    return {
        "status": "ok" if db_ok else "degraded",
        "service": "qfree-backend",
        "database": "connected" if db_ok else "unreachable",
    }


@app.get("/health")
@app.get("/api/health")
def health_check():
    return _health_payload()


@app.get("/")
def read_root():
    return {"message": "Welcome to qFREE API"}
