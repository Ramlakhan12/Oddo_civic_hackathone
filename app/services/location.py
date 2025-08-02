import math
from typing import List, Tuple
from sqlalchemy.orm import Session
from app.models.issue import Issue

class LocationService:
    """Service for location-based operations"""
    
    @staticmethod
    def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Calculate distance between two coordinates using Haversine formula"""
        # Convert latitude and longitude from degrees to radians
        lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
        
        # Haversine formula
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
        c = 2 * math.asin(math.sqrt(a))
        
        # Radius of earth in kilometers
        r = 6371
        return c * r
    
    @staticmethod
    def get_nearby_issues(
        db: Session, 
        user_lat: float, 
        user_lon: float, 
        radius_km: float = 3.0,
        status_filter: str = None,
        category_filter: str = None
    ) -> List[Issue]:
        """Get issues within specified radius with optional filters"""
        
        # Base query
        query = db.query(Issue).filter(Issue.is_hidden == False)
        
        # Apply filters
        if status_filter:
            query = query.filter(Issue.status == status_filter)
        if category_filter:
            query = query.filter(Issue.category == category_filter)
        
        # Get all issues (we'll filter by distance in Python for simplicity)
        # In production, consider using PostGIS for better performance
        all_issues = query.all()
        
        # Filter by distance
        nearby_issues = []
        for issue in all_issues:
            distance = LocationService.calculate_distance(
                user_lat, user_lon, issue.latitude, issue.longitude
            )
            if distance <= radius_km:
                # Add distance as computed property
                issue.distance_km = round(distance, 2)
                nearby_issues.append(issue)
        
        # Sort by distance
        nearby_issues.sort(key=lambda x: x.distance_km)
        return nearby_issues