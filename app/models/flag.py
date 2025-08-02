from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class Flag(Base):
    """Flag model for moderation"""
    __tablename__ = "flags"
    
    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    flagger_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # Nullable for anonymous
    reason = Column(String(100), nullable=False)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    issue = relationship("Issue", back_populates="flags")
    flagger = relationship("User", back_populates="flags")