from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.dependencies import CurrentUser, DbSession
from app.models.sprint import Sprint, SprintStatusEnum
from app.schemas.sprint import SprintCreate, SprintResponse, SprintUpdate

router = APIRouter(prefix="/sprints", tags=["Sprints"])


@router.get("/", response_model=list[SprintResponse])
async def list_sprints(
    db: DbSession,
    current_user: CurrentUser,
    project_id: int | None = None,
):
    query = select(Sprint).order_by(Sprint.created_at.desc())
    if project_id:
        query = query.where(Sprint.project_id == project_id)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/", response_model=SprintResponse, status_code=status.HTTP_201_CREATED)
async def create_sprint(payload: SprintCreate, db: DbSession, current_user: CurrentUser):
    if current_user.role not in ("ADMIN", "MANAGER"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins/managers can create sprints")

    sprint = Sprint(**payload.model_dump())
    db.add(sprint)
    await db.flush()
    await db.refresh(sprint)
    return sprint


@router.get("/{sprint_id}", response_model=SprintResponse)
async def get_sprint(sprint_id: int, db: DbSession, current_user: CurrentUser):
    result = await db.execute(select(Sprint).where(Sprint.id == sprint_id))
    sprint = result.scalar_one_or_none()
    if not sprint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sprint not found")
    return sprint


@router.patch("/{sprint_id}", response_model=SprintResponse)
async def update_sprint(sprint_id: int, payload: SprintUpdate, db: DbSession, current_user: CurrentUser):
    result = await db.execute(select(Sprint).where(Sprint.id == sprint_id))
    sprint = result.scalar_one_or_none()
    if not sprint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sprint not found")

    update_data = payload.model_dump(exclude_unset=True)

    if "is_active" in update_data and update_data["is_active"]:
        active_result = await db.execute(
            select(Sprint).where(
                Sprint.project_id == sprint.project_id,
                Sprint.is_active == True,
                Sprint.id != sprint_id,
            )
        )
        if active_result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Another sprint is already active in this project",
            )
        update_data["status"] = SprintStatusEnum.ACTIVE

    for field, value in update_data.items():
        setattr(sprint, field, value)

    await db.flush()
    await db.refresh(sprint)
    return sprint


@router.delete("/{sprint_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sprint(sprint_id: int, db: DbSession, current_user: CurrentUser):
    if current_user.role not in ("ADMIN", "MANAGER"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins/managers can delete sprints")

    result = await db.execute(select(Sprint).where(Sprint.id == sprint_id))
    sprint = result.scalar_one_or_none()
    if not sprint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sprint not found")
    await db.delete(sprint)
