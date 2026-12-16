"""Centralized loader for Backend/.env regardless of working directory."""

from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent
BACKEND_ENV_PATH = BACKEND_DIR / ".env"


def load_backend_env(override: bool = False) -> bool:
    """Load Backend/.env if present; falls back to default dotenv discovery."""
    if BACKEND_ENV_PATH.exists():
        return load_dotenv(BACKEND_ENV_PATH, override=override)
    return load_dotenv(override=override)
