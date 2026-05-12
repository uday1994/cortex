from fastapi import APIRouter, Query
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.dependencies import CurrentUser, DbSession
from app.models.activity import Activity
from app.schemas.activity import ActivityResponse

router = APIRouter(prefix="/activities", tags=["Activities"])


@router.get("/", response_model=list[ActivityResponse])
async def list_activities(
    db: DbSession,
    current_user: CurrentUser,
    project_id: int | None = None,
    issue_id: int | None = None,
    limit: int = Query(50, le=200),
):
    query = select(Activity).options(joinedload(Activity.user))

    if issue_id:
        query = query.where(Activity.issue_id == issue_id)
    elif project_id:
        query = query.where(Activity.project_id == project_id)

    query = query.order_by(Activity.created_at.desc()).limit(limit)
    result = await db.execute(query)
    return result.scalars().unique().all()
