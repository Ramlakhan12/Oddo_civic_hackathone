from sqlalchemy import (
    Column, Integer, String, Text, Float, DateTime, 
    Boolean, ForeignKey, Enum as SQLEnum
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from enum import Enum
from app.database import Base

class IssueStatus(str, Enum):
    """Issue status enumeration"""
    REPORTED = "reported"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"

class IssueCategory(str, Enum):
    """Issue category enumeration"""
    ROADS = "roads"
    LIGHTING = "lighting"
    WATER_SUPPLY = "water_supply"
    CLEANLINESS = "cleanliness"
    PUBLIC_SAFETY = "public_safety"
    OBSTRUCTIONS = "obstructions"

class Issue(Base):
    """Issue model with comprehensive tracking"""
    __tablename__ = "issues"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False, index=True)
    description = Column(Text, nullable=False)
    category = Column(SQLEnum(IssueCategory), nullable=False, index=True)
    status = Column(SQLEnum(IssueStatus), default=IssueStatus.REPORTED, index=True)
    
    # Location (required for proximity filtering)
    latitude = Column(Float, nullable=False, index=True)
    longitude = Column(Float, nullable=False, index=True)
    address = Column(String(500), nullable=True)
    
    # Reporting details
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # Nullable for anonymous
    is_anonymous = Column(Boolean, default=False)
    
    # Media
    photos = Column(Text, nullable=True)  # JSON array of photo URLs
    
    # Moderation
    is_hidden = Column(Boolean, default=False)
    flag_count = Column(Integer, default=0)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    
    # Relationships
    reporter = relationship("User", back_populates="issues")
    status_logs = relationship("IssueStatusLog", back_populates="issue", cascade="all, delete-orphan")
    flags = relationship("Flag", back_populates="issue", cascade="all, delete-orphan")

class IssueStatusLog(Base):
    """Track status changes for transparency"""
    __tablename__ = "issue_status_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    old_status = Column(SQLEnum(IssueStatus), nullable=True)
    new_status = Column(SQLEnum(IssueStatus), nullable=False)
    comment = Column(Text, nullable=True)
    changed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    changed_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    issue = relationship("Issue", back_populates="status_logs")
    changer = relationship("User")