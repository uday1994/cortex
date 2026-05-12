from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.user import UserResponse


class CommentBase(BaseModel):
    body: str = Field(min_length=1)


class CommentCreate(CommentBase):
    issue_id: int


class CommentUpdate(BaseModel):
    body: str = Field(min_length=1)


class CommentResponse(CommentBase):
    id: int
    issue_id: int
    author_id: int
    author: UserResponse | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
