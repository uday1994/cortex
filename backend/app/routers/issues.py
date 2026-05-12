from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import joinedload

from app.dependencies import CurrentUser, DbSession
from app.models.activity import Activity
from app.models.issue import Issue, IssueLink, IssueTypeEnum, PriorityEnum, StatusEnum
from app.models.project import Project
from app.schemas.issue import (
    IssueCreate,
    IssueLinkCreate,
    IssueLinkResponse,
    IssueMoveRequest,
    IssueResponse,
    IssueUpdate,
)

router = APIRouter(prefix="/issues", tags=["Issues"])


async def _generate_issue_key(db, project_id: int) -> str:
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    count_result = await db.execute(
        select(func.count(Issue.id)).where(Issue.project_id == project_id)
    )
    count = count_result.scalar() or 0
    return f"{project.key}-{count + 1}"


@router.get("/", response_model=list[IssueResponse])
async def list_issues(
    db: DbSession,
    current_user: CurrentUser,
    project_id: int | None = None,
    sprint_id: int | None = None,
    status_filter: StatusEnum | None = Query(None, alias="status"),
    issue_type: IssueTypeEnum | None = None,
    priority: PriorityEnum | None = None,
    assignee_id: int | None = None,
):
    query = select(Issue).options(
        joinedload(Issue.assignee),
        joinedload(Issue.reporter),
    )

    if project_id:
        query = query.where(Issue.project_id == project_id)
    if sprint_id:
        query = query.where(Issue.sprint_id == sprint_id)
    if status_filter:
        query = query.where(Issue.status == status_filter)
    if issue_type:
        query = query.where(Issue.issue_type == issue_type)
    if priority:
        query = query.where(Issue.priority == priority)
    if assignee_id:
        query = query.where(Issue.assignee_id == assignee_id)

    query = query.order_by(Issue.order, Issue.created_at.desc())
    result = await db.execute(query)
    return result.scalars().unique().all()


@router.post("/", response_model=IssueResponse, status_code=status.HTTP_201_CREATED)
async def create_issue(payload: IssueCreate, db: DbSession, current_user: CurrentUser):
    issue_key = await _generate_issue_key(db, payload.project_id)
    issue = Issue(
        **payload.model_dump(),
        key=issue_key,
        reporter_id=current_user.id,
    )
    db.add(issue)
    await db.flush()
    await db.refresh(issue, attribute_names=["assignee", "reporter"])

    db.add(Activity(
        action="CREATED", entity_type="issue", entity_id=issue.id,
        detail=f"Created {issue.issue_type.value} {issue.key}: {issue.title}",
        project_id=issue.project_id, issue_id=issue.id, user_id=current_user.id,
    ))
    return issue


@router.get("/{issue_id}", response_model=IssueResponse)
async def get_issue(issue_id: int, db: DbSession, current_user: CurrentUser):
    result = await db.execute(
        select(Issue)
        .options(joinedload(Issue.assignee), joinedload(Issue.reporter))
        .where(Issue.id == issue_id)
    )
    issue = result.scalar_one_or_none()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")
    return issue


@router.patch("/{issue_id}", response_model=IssueResponse)
async def update_issue(issue_id: int, payload: IssueUpdate, db: DbSession, current_user: CurrentUser):
    result = await db.execute(select(Issue).where(Issue.id == issue_id))
    issue = result.scalar_one_or_none()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")

    update_data = payload.model_dump(exclude_unset=True)

    if "status" in update_data:
        new_status = update_data["status"]
        if new_status == StatusEnum.READY_FOR_PRODUCTION and current_user.role != "QA":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only QA can move issues to 'Ready for Production'",
            )
        if new_status == StatusEnum.DONE and current_user.role not in ("ADMIN", "MANAGER"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only Admin or Manager can move issues to 'Done'",
            )

    for field, value in update_data.items():
        old_val = getattr(issue, field, None)
        setattr(issue, field, value)
        if str(old_val) != str(value):
            action = "STATUS_CHANGED" if field == "status" else "ASSIGNED" if field == "assignee_id" else "UPDATED"
            db.add(Activity(
                action=action, entity_type="issue", entity_id=issue.id,
                field_name=field, old_value=str(old_val) if old_val else None,
                new_value=str(value) if value else None,
                project_id=issue.project_id, issue_id=issue.id, user_id=current_user.id,
            ))

    await db.flush()
    await db.refresh(issue, attribute_names=["assignee", "reporter"])
    return issue


@router.delete("/{issue_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_issue(issue_id: int, db: DbSession, current_user: CurrentUser):
    result = await db.execute(select(Issue).where(Issue.id == issue_id))
    issue = result.scalar_one_or_none()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")
    db.add(Activity(
        action="DELETED", entity_type="issue", entity_id=issue.id,
        detail=f"Deleted {issue.key}: {issue.title}",
        project_id=issue.project_id, issue_id=None, user_id=current_user.id,
    ))
    await db.delete(issue)


@router.patch("/{issue_id}/move", response_model=IssueResponse)
async def move_issue(issue_id: int, payload: IssueMoveRequest, db: DbSession, current_user: CurrentUser):
    result = await db.execute(select(Issue).where(Issue.id == issue_id))
    issue = result.scalar_one_or_none()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")

    if payload.status is not None:
        if payload.status == StatusEnum.READY_FOR_PRODUCTION and current_user.role != "QA":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only QA can move to Ready for Production")
        if payload.status == StatusEnum.DONE and current_user.role not in ("ADMIN", "MANAGER"):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only Admin/Manager can mark as Done")
        old_status = issue.status
        issue.status = payload.status
        db.add(Activity(
            action="STATUS_CHANGED", entity_type="issue", entity_id=issue.id,
            field_name="status", old_value=str(old_status.value), new_value=str(payload.status.value),
            project_id=issue.project_id, issue_id=issue.id, user_id=current_user.id,
        ))
    if payload.sprint_id is not None:
        issue.sprint_id = payload.sprint_id
    if payload.order is not None:
        issue.order = payload.order

    await db.flush()
    await db.refresh(issue, attribute_names=["assignee", "reporter"])
    return issue


@router.post("/links", response_model=IssueLinkResponse, status_code=status.HTTP_201_CREATED)
async def create_issue_link(payload: IssueLinkCreate, db: DbSession, current_user: CurrentUser):
    for issue_id in (payload.source_id, payload.target_id):
        result = await db.execute(select(Issue).where(Issue.id == issue_id))
        if not result.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Issue {issue_id} not found")

    link = IssueLink(**payload.model_dump())
    db.add(link)
    await db.flush()
    await db.refresh(link)
    return link


@router.delete("/links/{link_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_issue_link(link_id: int, db: DbSession, current_user: CurrentUser):
    result = await db.execute(select(IssueLink).where(IssueLink.id == link_id))
    link = result.scalar_one_or_none()
    if not link:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Link not found")
    await db.delete(link)
