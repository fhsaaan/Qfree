import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker


def resolve_database_url() -> str:
    for env_key in (
        "DATABASE_URL",
        "POSTGRES_URL",
        "POSTGRES_PRISMA_URL",
        "POSTGRES_URL_NON_POOLING",
    ):
        explicit = os.getenv(env_key)
        if explicit:
            if explicit.startswith("postgres://"):
                return "postgresql://" + explicit[len("postgres://"):]
            return explicit

    pg_server = os.getenv("POSTGRES_SERVER")
    if pg_server:
        pg_user = os.getenv("POSTGRES_USER", "postgres")
        pg_pass = os.getenv("POSTGRES_PASSWORD", "postgres")
        pg_db = os.getenv("POSTGRES_DB", "qfree")
        pg_port = os.getenv("POSTGRES_PORT", "5432")
        return f"postgresql://{pg_user}:{pg_pass}@{pg_server}:{pg_port}/{pg_db}"

    # Serverless deployments have read-only app directories; use writable /tmp when no DB is attached.
    if os.getenv("VERCEL"):
        return "sqlite:////tmp/qfree.db"

    # Local zero-config fallback for development outside Docker
    return "sqlite:///./qfree.db"


SQLALCHEMY_DATABASE_URL = resolve_database_url()

if SQLALCHEMY_DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
    )
elif os.getenv("VERCEL"):
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL,
        pool_pre_ping=True,
        pool_size=2,
        max_overflow=3,
    )
else:
    engine = create_engine(SQLALCHEMY_DATABASE_URL, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
