from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
import json
from datetime import datetime

from app.models.issue import Issue, IssueStatusLog, IssueStatus
from app.models.flag import Flag
from app.models.user import User
from app.schemas.issue import IssueCreate, IssueUpdate
from app.services.notification import NotificationService
from app.config import settings

class IssueService:
    """Service for issue management"""
    
    @staticmethod
    def create_issue(db: Session, issue_data: IssueCreate, user_id: Optional[int] = None) -> Issue:
        """Create a new issue"""
        
        # Create issue
        db_issue = Issue(
            title=issue_data.title,
            description=issue_data.description,
            category=issue_data.category,
            latitude=issue_data.latitude,
            longitude=issue_data.longitude,
            address=issue_data.address,
            is_anonymous=issue_data.is_anonymous,
            reporter_id=user_id if not issue_data.is_anonymous else None,
            photos=json.dumps(issue_data.photos) if issue_data.photos else None
        )
        
        db.add(db_issue)
        db.commit()
        db.refresh(db_issue)
        
        # Create initial status log
        status_log = IssueStatusLog(
            issue_id=db_issue.id,
            old_status=None,
            new_status=IssueStatus.REPORTED,
            comment="Issue reported",
            changed_by=user_id
        )
        db.add(status_log)
        db.commit()
        
        return db_issue
    
    @staticmethod
    def update_issue_status(
        db: Session, 
        issue_id: int, 
        update_data: IssueUpdate, 
        admin_id: int
    ) -> Optional[Issue]:
        """Update issue status (admin only)"""
        
        issue = db.query(Issue).filter(Issue.id == issue_id).first()
        if not issue:
            return None
        
        old_status = issue.status
        issue.status = update_data.status
        issue.updated_at = datetime.utcnow()
        
        if update_data.status == IssueStatus.RESOLVED:
            issue.resolved_at = datetime.utcnow()
        
        # Create status log
        status_log = IssueStatusLog(
            issue_id=issue_id,
            old_status=old_status,
            new_status=update_data.status,
            comment=update_data.comment,
            changed_by=admin_id
        )
        
        db.add(status_log)
        db.commit()
        db.refresh(issue)
        
        # Send notification to reporter
        if issue.reporter_id and settings.NOTIFICATION_ENABLED:
            NotificationService.notify_status_change(
                db, issue.reporter_id, issue, old_status, update_data.status
            )
        
        return issue
    
    @staticmethod
    def flag_issue(db: Session, issue_id: int, reason: str, details: str, user_id: Optional[int] = None) -> bool:
        """Flag an issue for moderation"""
        
        # Check if already flagged by this user
        if user_id:
            existing_flag = db.query(Flag).filter(
                Flag.issue_id == issue_id,
                Flag.flagger_id == user_id
            ).first()
            if existing_flag:
                return False  # Already flagged
        
        # Create flag
        flag = Flag(
            issue_id=issue_id,
            flagger_id=user_id,
            reason=reason,
            details=details
        )
        db.add(flag)
        
        # Update flag count
        issue = db.query(Issue).filter(Issue.id == issue_id).first()
        if issue:
            issue.flag_count += 1
            
            # Auto-hide if threshold reached
            if issue.flag_count >= settings.AUTO_HIDE_FLAG_THRESHOLD:
                issue.is_hidden = True
        
        db.commit()
        return True
    
    @staticmethod
    def get_issue_with_logs(db: Session, issue_id: int) -> Optional[Issue]:
        """Get issue with status logs for transparency"""
        return db.query(Issue).filter(Issue.id == issue_id).first()
