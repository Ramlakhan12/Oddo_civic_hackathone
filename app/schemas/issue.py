from pydantic import BaseModel, Field, validator
from typing import List, Optional
from datetime import datetime
from app.models.issue import IssueStatus, IssueCategory

class IssueCreate(BaseModel):
    """Schema for creating new issues"""
    title: str = Field(..., min_length=5, max_length=200)
    description: str = Field(..., min_length=10, max_length=2000)
    category: IssueCategory
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    address: Optional[str] = Field(None, max_length=500)
    is_anonymous: bool = False
    photos: Optional[List[str]] = Field(None, max_items=3)

class IssueUpdate(BaseModel):
    """Schema for updating issue status (admin only)"""
    status: IssueStatus
    comment: Optional[str] = Field(None, max_length=1000)

class IssueResponse(BaseModel):
    """Schema for issue responses"""
    id: int
    title: str
    description: str
    category: IssueCategory
    status: IssueStatus
    latitude: float
    longitude: float
    address: Optional[str]
    is_anonymous: bool
    photos: Optional[List[str]]
    flag_count: int
    created_at: datetime
    updated_at: Optional[datetime]
    resolved_at: Optional[datetime]
    reporter_id: Optional[int]
    distance_km: Optional[float] = None  # Calculated field
    
    class Config:
        from_attributes = True

class IssueFilter(BaseModel):
    """Schema for filtering issues"""
    status: Optional[IssueStatus] = None
    category: Optional[IssueCategory] = None
    radius_km: Optional[float] = Field(None, ge=0.1, le=5.0)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
