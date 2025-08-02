from sqlalchemy.orm import Session
from typing import Optional
import logging

from app.models.user import User
from app.models.issue import Issue, IssueStatus

logger = logging.getLogger(__name__)

class NotificationService:
    """Service for user notifications"""
    
    @staticmethod
    def notify_status_change(
        db: Session,
        user_id: int,
        issue: Issue,
        old_status: IssueStatus,
        new_status: IssueStatus
    ):
        """Notify user of issue status change"""
        
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return
        
        # In a real application, you would send email, SMS, or push notifications
        # For this example, we'll just log the notification
        logger.info(
            f"Notification: Issue #{issue.id} '{issue.title}' status changed "
            f"from {old_status.value} to {new_status.value} for user {user.email or user.username}"
        )
        
        # TODO: Implement actual notification delivery
        # - Email notifications
        # - Push notifications
        # - In-app notifications