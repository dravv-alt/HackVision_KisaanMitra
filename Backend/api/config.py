from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional
import os

from Backend.env_loader import BACKEND_ENV_PATH, load_backend_env

load_backend_env()

class Settings(BaseSettings):
    PROJECT_NAME: str = "KisaanMitra API"
    API_V1_STR: str = "/api/v1"
    
    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:8000",
        "*"
    ]
    
    # Database
    MONGODB_URI: str = os.getenv("MONGODB_URI") or os.getenv("MONGO_URI", "mongodb://localhost:27017")
    DATABASE_NAME: str = os.getenv("DATABASE_NAME") or os.getenv("MONGODB_DB_NAME", "KisaanMitra")
    
    # External APIs
    OPENWEATHER_API_KEY: Optional[str] = os.getenv("OPENWEATHER_API_KEY")
    GROQ_API_KEY: Optional[str] = os.getenv("GROQ_API_KEY")
    GEMINI_API_KEY: Optional[str] = os.getenv("GEMINI_API_KEY")

    model_config = SettingsConfigDict(
        case_sensitive=True,
        env_file=str(BACKEND_ENV_PATH),
        extra="ignore"
    )

settings = Settings()
