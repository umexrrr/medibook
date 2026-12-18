from typing import Optional
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.user import User
from app.services.email_service import send_email_notification


def create_notification(
    db: Session,
    *,
    user_id: int,
    title: str,
    message: str,
    notif_type: str = "appointment",
    related_appointment_id: Optional[int] = None,
    send_email: bool = True,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=notif_type,
        related_appointment_id=related_appointment_id,
        is_read=False,
    )
    db.add(notif)

    if send_email:
        user = db.get(User, user_id)
        if user and user.email:
            send_email_notification(user.email, f"[MediBook] {title}", message)

    return notif
