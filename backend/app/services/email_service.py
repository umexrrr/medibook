import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("medibook.email")


def send_email_notification(to_email: str, subject: str, body: str) -> bool:
    """
    Send an email via SMTP if SMTP_HOST is configured.
    Returns True if sent, False if skipped or failed (non-blocking fallback).
    """
    if not settings.SMTP_HOST:
        logger.debug("SMTP not configured; skipping email to %s (%s)", to_email, subject)
        return False

    msg = EmailMessage()
    msg["From"] = settings.SMTP_FROM_EMAIL
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(body)

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.warning("Failed to send email to %s: %s", to_email, exc)
        return False
