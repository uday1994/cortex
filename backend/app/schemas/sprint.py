from datetime import datetime

from pydantic import BaseModel, Field

from app.models.sprint import SprintStatusEnum


class SprintBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    goal: str | None = Field(None, max_length=500)
    project_id: int


class SprintCreate(SprintBase):
    start_date: datetime | None = None
    end_date: datetime | None = None


class SprintUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=255)
    goal: str | None = Field(None, max_length=500)
    status: SprintStatusEnum | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None
    is_active: bool | None = None


class SprintResponse(SprintBase):
    id: int
    status: SprintStatusEnum
    start_date: datetime | None = None
    end_date: datetime | None = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
