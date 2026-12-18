from datetime import datetime, date, time, timezone
from zoneinfo import ZoneInfo

from app.core.config import settings


def get_app_timezone() -> ZoneInfo:
    return ZoneInfo(settings.APP_TIMEZONE)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def app_now() -> datetime:
    return datetime.now(get_app_timezone())


def combine_local_datetime(d: date, t: time) -> datetime:
    return datetime.combine(d, t, tzinfo=get_app_timezone())
