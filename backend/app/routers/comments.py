from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.dependencies import CurrentUser, DbSession
from app.models.comment import Comment
from app.schemas.comment import CommentCreate, CommentResponse, CommentUpdate

router = APIRouter(prefix="/comments", tags=["Comments"])


@router.get("/", response_model=list[CommentResponse])
async def list_comments(
    db: DbSession,
    current_user: CurrentUser,
    issue_id: int | None = None,
):
    query = select(Comment).options(joinedload(Comment.author)).order_by(Comment.created_at.desc())
    if issue_id:
        query = query.where(Comment.issue_id == issue_id)
    result = await db.execute(query)
    return result.scalars().unique().all()


@router.post("/", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
async def create_comment(payload: CommentCreate, db: DbSession, current_user: CurrentUser):
    comment = Comment(
        body=payload.body,
        issue_id=payload.issue_id,
        author_id=current_user.id,
    )
    db.add(comment)
    await db.flush()
    await db.refresh(comment, attribute_names=["author"])
    return comment


@router.patch("/{comment_id}", response_model=CommentResponse)
async def update_comment(comment_id: int, payload: CommentUpdate, db: DbSession, current_user: CurrentUser):
    result = await db.execute(
        select(Comment).options(joinedload(Comment.author)).where(Comment.id == comment_id)
    )
    comment = result.scalar_one_or_none()
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")
    if comment.author_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    comment.body = payload.body
    await db.flush()
    await db.refresh(comment, attribute_names=["author"])
    return comment


@router.delete("/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(comment_id: int, db: DbSession, current_user: CurrentUser):
    result = await db.execute(select(Comment).where(Comment.id == comment_id))
    comment = result.scalar_one_or_none()
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")
    if comment.author_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    await db.delete(comment)
