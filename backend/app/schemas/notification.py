from datetime import datetime

from pydantic import BaseModel

from app.models.notification import NotificationTypeEnum


class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    notification_type: NotificationTypeEnum
    is_read: bool
    issue_id: int | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class NotificationMarkRead(BaseModel):
    notification_ids: list[int]
