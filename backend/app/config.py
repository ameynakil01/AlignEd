import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", str(BASE_DIR.parent / ".env")),
        extra="ignore"
    )

    APP_NAME: str = "AlignED API"
    APP_VERSION: str = "1.0.0"
    APP_DEBUG: bool = True
    
    # Database persistence (normalize postgres:// -> postgresql:// for SQLAlchemy 2.x)
    _raw_db_url: str = os.getenv("DATABASE_URL", f"sqlite:///{(BASE_DIR.parent / 'aligned.db').as_posix()}")
    DATABASE_URL: str = _raw_db_url.replace("postgres://", "postgresql://", 1) if _raw_db_url.startswith("postgres://") else _raw_db_url
    
    # JWT Authentication
    JWT_SECRET: str = os.getenv("JWT_SECRET", "aligned-super-secret-jwt-key-2026-production")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # AI & Model configs
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", os.getenv("ALIGNED_GEMINI_API_KEY", ""))
    GEMINI_MODEL: str = "gemini-3.8-flash"
    FALLBACK_GEMINI_MODEL: str = "gemini-1.5-flash"
    EMBEDDING_MODEL_NAME: str = "all-MiniLM-L6-v2"
    _default_local_embeddings: str = "false" if os.getenv("RENDER") else "true"
    USE_LOCAL_EMBEDDINGS: bool = os.getenv("USE_LOCAL_EMBEDDINGS", _default_local_embeddings).lower() in ("1", "true", "yes")
    SPACY_MODEL_NAME: str = "en_core_web_sm"
    
    # Gap Engine settings
    SIMILARITY_THRESHOLD: float = 0.70
    
    # File Paths
    BENCHMARKS_FILE: Path = BASE_DIR / "data" / "role_benchmarks.json"
    
    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173", "*"]

settings = Settings()
