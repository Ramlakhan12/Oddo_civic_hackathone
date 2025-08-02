from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    """Application settings with environment variable support"""
    
    # Database - Using SQLite for development
    DATABASE_URL: str = "sqlite:///./civictrack.db"
    
    # Security
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    ALGORITHM: str = "HS256"
    
    # CORS
    ALLOWED_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:8080", "http://127.0.0.1:5173"]
    ALLOWED_HOSTS: List[str] = ["localhost", "127.0.0.1"]
    
    # File Upload
    MAX_FILE_SIZE: int = 5 * 1024 * 1024  # 5MB
    ALLOWED_EXTENSIONS: List[str] = [".jpg", ".jpeg", ".png", ".gif"]
    UPLOAD_DIR: str = "uploads"
    
    # Location
    MAX_RADIUS_KM: float = 5.0
    DEFAULT_RADIUS_KM: float = 3.0
    
    # Moderation
    AUTO_HIDE_FLAG_THRESHOLD: int = 3
    
    # Notifications
    NOTIFICATION_ENABLED: bool = True
    
    class Config:
        env_file = ".env"

settings = Settings()