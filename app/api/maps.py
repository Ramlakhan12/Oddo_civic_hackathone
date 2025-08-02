from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.services.location import LocationService
from app.models.issue import IssueStatus, IssueCategory
from app.schemas.issue import IssueResponse

router = APIRouter()

@router.get("/pins", response_model=List[dict])
async def get_map_pins(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
    radius_km: Optional[float] = Query(3.0, ge=0.1, le=5.0),
    status_filter: Optional[IssueStatus] = None,
    category_filter: Optional[IssueCategory] = None,
    db: Session = Depends(get_db)
):
    """Get issue pins for map display"""
    
    issues = LocationService.get_nearby_issues(
        db, latitude, longitude, radius_km, status_filter, category_filter
    )
    
    pins = []
    for issue in issues:
        pins.append({
            "id": issue.id,
            "latitude": issue.latitude,
            "longitude": issue.longitude,
            "title": issue.title,
            "category": issue.category.value,
            "status": issue.status.value,
            "created_at": issue.created_at.isoformat(),
            "distance_km": getattr(issue, 'distance_km', 0)
        })
    
    return pins
