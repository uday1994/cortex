from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select, update

from app.dependencies import CurrentUser, DbSession
from app.models.notification import Notification
from app.schemas.notification import NotificationMarkRead, NotificationResponse

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("/", response_model=list[NotificationResponse])
async def list_notifications(
    db: DbSession,
    current_user: CurrentUser,
    unread_only: bool = False,
):
    query = select(Notification).where(Notification.user_id == current_user.id)
    if unread_only:
        query = query.where(Notification.is_read == False)
    query = query.order_by(Notification.created_at.desc()).limit(50)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/count")
async def unread_count(db: DbSession, current_user: CurrentUser):
    from sqlalchemy import func

    result = await db.execute(
        select(func.count(Notification.id)).where(
            Notification.user_id == current_user.id,
            Notification.is_read == False,
        )
    )
    return {"unread_count": result.scalar() or 0}


@router.patch("/read")
async def mark_as_read(payload: NotificationMarkRead, db: DbSession, current_user: CurrentUser):
    await db.execute(
        update(Notification)
        .where(
            Notification.id.in_(payload.notification_ids),
            Notification.user_id == current_user.id,
        )
        .values(is_read=True)
    )
    return {"marked_read": len(payload.notification_ids)}


@router.patch("/read-all")
async def mark_all_as_read(db: DbSession, current_user: CurrentUser):
    await db.execute(
        update(Notification)
        .where(
            Notification.user_id == current_user.id,
            Notification.is_read == False,
        )
        .values(is_read=True)
    )
    return {"status": "all notifications marked as read"}


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_notification(notification_id: int, db: DbSession, current_user: CurrentUser):
    result = await db.execute(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
    )
    notification = result.scalar_one_or_none()
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    await db.delete(notification)
