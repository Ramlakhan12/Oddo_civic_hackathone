from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session
from typing import List, Optional
import json
import os
import uuid
from PIL import Image

from app.database import get_db
from app.models.user import User
from app.models.issue import Issue, IssueStatus, IssueCategory
from app.schemas.issue import IssueCreate, IssueResponse, IssueUpdate, IssueFilter
from app.services.issue import IssueService
from app.services.location import LocationService
from app.api.deps import get_current_user, get_current_admin_user
from app.config import settings

router = APIRouter()
security = HTTPBearer()

@router.post("/", response_model=IssueResponse, status_code=status.HTTP_201_CREATED)
async def create_issue(
    issue_data: IssueCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """Create a new issue report"""
    
    # Validate anonymous reporting
    if not issue_data.is_anonymous and not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required for non-anonymous reporting"
        )
    
    user_id = current_user.id if current_user and not issue_data.is_anonymous else None
    
    try:
        issue = IssueService.create_issue(db, issue_data, user_id)
        return IssueResponse.from_orm(issue)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create issue: {str(e)}"
        )

@router.get("/nearby", response_model=List[IssueResponse])
async def get_nearby_issues(
    latitude: float,
    longitude: float,
    radius_km: Optional[float] = 3.0,
    status_filter: Optional[IssueStatus] = None,
    category_filter: Optional[IssueCategory] = None,
    db: Session = Depends(get_db)
):
    """Get issues within specified radius"""
    
    # Validate radius
    if radius_km > settings.MAX_RADIUS_KM:
        radius_km = settings.MAX_RADIUS_KM
    
    try:
        issues = LocationService.get_nearby_issues(
            db, latitude, longitude, radius_km, status_filter, category_filter
        )
        
        return [IssueResponse.from_orm(issue) for issue in issues]
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve issues: {str(e)}"
        )

@router.get("/{issue_id}", response_model=IssueResponse)
async def get_issue_detail(
    issue_id: int,
    db: Session = Depends(get_db)
):
    """Get detailed issue information with status logs"""
    
    issue = IssueService.get_issue_with_logs(db, issue_id)
    if not issue:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Issue not found"
        )
    
    if issue.is_hidden:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Issue not available"
        )
    
    return IssueResponse.from_orm(issue)

@router.put("/{issue_id}/status", response_model=IssueResponse)
async def update_issue_status(
    issue_id: int,
    update_data: IssueUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Update issue status (admin only)"""
    
    issue = IssueService.update_issue_status(db, issue_id, update_data, current_admin.id)
    if not issue:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Issue not found"
        )
    
    return IssueResponse.from_orm(issue)

@router.post("/{issue_id}/flag")
async def flag_issue(
    issue_id: int,
    reason: str = Form(...),
    details: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """Flag an issue for moderation"""
    
    user_id = current_user.id if current_user else None
    
    success = IssueService.flag_issue(db, issue_id, reason, details, user_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Issue already flagged by this user or flagging failed"
        )
    
    return {"message": "Issue flagged successfully"}

@router.post("/upload-photos")
async def upload_photos(
    files: List[UploadFile] = File(...),
    current_user: Optional[User] = Depends(get_current_user)
):
    """Upload photos for issue reporting"""
    
    if len(files) > 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum 3 photos allowed"
        )
    
    uploaded_files = []
    
    for file in files:
        # Validate file type
        if not any(file.filename.lower().endswith(ext) for ext in settings.ALLOWED_EXTENSIONS):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type. Allowed: {', '.join(settings.ALLOWED_EXTENSIONS)}"
            )
        
        # Validate file size
        if file.size > settings.MAX_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File size exceeds {settings.MAX_FILE_SIZE / (1024*1024)}MB limit"
            )
        
        # Generate unique filename
        file_ext = os.path.splitext(file.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_ext}"
        file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
        
        # Save file
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Optimize image
        try:
            with Image.open(file_path) as img:
                # Resize if too large
                if img.width > 1200 or img.height > 1200:
                    img.thumbnail((1200, 1200), Image.Resampling.LANCZOS)
                    img.save(file_path, optimize=True, quality=85)
        except Exception:
            pass  # If optimization fails, keep original
        
        uploaded_files.append(f"/uploads/{unique_filename}")
    
    return {"photos": uploaded_files}