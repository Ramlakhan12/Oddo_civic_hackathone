from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List, Optional
from datetime import datetime, timedelta

from app.database import get_db
from app.models.user import User
from app.models.issue import Issue, IssueCategory, IssueStatus
from app.models.flag import Flag
from app.api.deps import get_current_admin_user
from app.services.issue import IssueService

router = APIRouter()

@router.get("/dashboard")
async def get_admin_dashboard(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Get admin dashboard analytics"""
    
    # Total issues
    total_issues = db.query(Issue).count()
    
    # Issues by status
    status_counts = db.query(
        Issue.status, func.count(Issue.id)
    ).group_by(Issue.status).all()
    
    # Issues by category
    category_counts = db.query(
        Issue.category, func.count(Issue.id)
    ).group_by(Issue.category).all()
    
    # Recent issues (last 7 days)
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_issues = db.query(Issue).filter(
        Issue.created_at >= week_ago
    ).count()
    
    # Flagged issues
    flagged_issues = db.query(Issue).filter(
        Issue.flag_count > 0,
        Issue.is_hidden == False
    ).count()
    
    # Hidden issues
    hidden_issues = db.query(Issue).filter(Issue.is_hidden == True).count()
    
    return {
        "total_issues": total_issues,
        "recent_issues": recent_issues,
        "flagged_issues": flagged_issues,
        "hidden_issues": hidden_issues,
        "status_distribution": dict(status_counts),
        "category_distribution": dict(category_counts)
    }

@router.get("/flagged-issues")
async def get_flagged_issues(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Get issues flagged for review"""
    
    flagged_issues = db.query(Issue).filter(
        Issue.flag_count > 0
    ).order_by(desc(Issue.flag_count), desc(Issue.created_at)).offset(skip).limit(limit).all()
    
    return flagged_issues

@router.post("/issues/{issue_id}/hide")
async def hide_issue(
    issue_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Hide an issue from public view"""
    
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Issue not found"
        )
    
    issue.is_hidden = True
    db.commit()
    
    return {"message": "Issue hidden successfully"}

@router.post("/issues/{issue_id}/unhide")
async def unhide_issue(
    issue_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Unhide an issue and make it visible again"""
    
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Issue not found"
        )
    
    issue.is_hidden = False
    issue.flag_count = 0  # Reset flag count
    db.commit()
    
    return {"message": "Issue unhidden successfully"}

@router.post("/users/{user_id}/ban")
async def ban_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Ban a user from posting"""
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    if user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot ban admin users"
        )
    
    user.is_banned = True
    db.commit()
    
    return {"message": "User banned successfully"}

@router.post("/users/{user_id}/unban")
async def unban_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Unban a user"""
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    user.is_banned = False
    db.commit()
    
    return {"message": "User unbanned successfully"}