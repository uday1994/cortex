from datetime import datetime

from pydantic import BaseModel

from app.models.activity import ActivityActionEnum
from app.schemas.user import UserResponse


class ActivityResponse(BaseModel):
    id: int
    action: ActivityActionEnum
    entity_type: str
    entity_id: int
    field_name: str | None = None
    old_value: str | None = None
    new_value: str | None = None
    detail: str | None = None
    project_id: int | None = None
    issue_id: int | None = None
    user_id: int
    user: UserResponse | None = None
    created_at: datetime

    model_config = {"from_attributes": True}
