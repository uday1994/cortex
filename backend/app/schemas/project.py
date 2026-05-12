from datetime import datetime

from pydantic import BaseModel, Field

from app.models.project import ProjectTypeEnum
from app.schemas.user import UserResponse


class ProjectBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    key: str = Field(min_length=2, max_length=10, pattern=r"^[A-Z][A-Z0-9]+$")
    description: str | None = None
    project_type: ProjectTypeEnum = ProjectTypeEnum.SCRUM


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = None
    project_type: ProjectTypeEnum | None = None


class ProjectResponse(ProjectBase):
    id: int
    owner_id: int
    owner: UserResponse | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
