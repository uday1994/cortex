from datetime import datetime

from pydantic import BaseModel, Field

from app.models.issue import (
    EnvironmentEnum,
    IssueTypeEnum,
    LinkTypeEnum,
    PriorityEnum,
    SeverityEnum,
    StatusEnum,
)
from app.schemas.user import UserResponse


class IssueBase(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    description: str | None = None
    issue_type: IssueTypeEnum
    priority: PriorityEnum = PriorityEnum.MEDIUM
    severity: SeverityEnum | None = None
    environment: EnvironmentEnum | None = None
    story_points: float | None = Field(None, ge=0, le=100)
    labels: str | None = None
    steps_to_reproduce: str | None = None
    due_date: datetime | None = None


class IssueCreate(IssueBase):
    project_id: int
    assignee_id: int | None = None
    sprint_id: int | None = None
    parent_id: int | None = None


class IssueUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=500)
    description: str | None = None
    status: StatusEnum | None = None
    priority: PriorityEnum | None = None
    severity: SeverityEnum | None = None
    environment: EnvironmentEnum | None = None
    story_points: float | None = Field(None, ge=0, le=100)
    labels: str | None = None
    steps_to_reproduce: str | None = None
    assignee_id: int | None = None
    sprint_id: int | None = None
    parent_id: int | None = None
    due_date: datetime | None = None
    order: int | None = None


class IssueResponse(IssueBase):
    id: int
    key: str
    status: StatusEnum
    project_id: int
    assignee_id: int | None = None
    reporter_id: int
    sprint_id: int | None = None
    parent_id: int | None = None
    order: int
    assignee: UserResponse | None = None
    reporter: UserResponse | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class IssueLinkCreate(BaseModel):
    source_id: int
    target_id: int
    link_type: LinkTypeEnum


class IssueLinkResponse(BaseModel):
    id: int
    source_id: int
    target_id: int
    link_type: LinkTypeEnum
    created_at: datetime

    model_config = {"from_attributes": True}


class IssueMoveRequest(BaseModel):
    status: StatusEnum | None = None
    sprint_id: int | None = None
    order: int | None = None
