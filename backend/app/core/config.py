import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_DEV_SECRET = "super_secret_key_change_me_in_production"


class Settings(BaseSettings):
    ENV: str = os.getenv("ENV", "development")
    SECRET_KEY: str = DEFAULT_DEV_SECRET
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    DATABASE_URL: str = ""
    REDIS_URL: str = "redis://localhost:6379/0"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]
        for vercel_host_var in (
            "VERCEL_URL",
            "VERCEL_BRANCH_URL",
            "VERCEL_PROJECT_PRODUCTION_URL",
        ):
            host = os.getenv(vercel_host_var, "").strip()
            if host:
                origin = host if host.startswith("http") else f"https://{host}"
                if origin not in origins:
                    origins.append(origin)
        return origins

    def validate_production(self) -> None:
        if self.ENV.lower() == "production" and (
            not self.SECRET_KEY or self.SECRET_KEY == DEFAULT_DEV_SECRET or len(self.SECRET_KEY) < 16
        ):
            raise RuntimeError(
                "SECRET_KEY must be set to a strong secret (>= 16 chars) when ENV=production."
            )


settings = Settings()
