from app.routers.auth import router as auth_router
from app.routers.users import router as users_router
from app.routers.projects import router as projects_router
from app.routers.issues import router as issues_router
from app.routers.sprints import router as sprints_router
from app.routers.comments import router as comments_router
from app.routers.notifications import router as notifications_router
from app.routers.activities import router as activities_router

__all__ = [
    "auth_router",
    "users_router",
    "projects_router",
    "issues_router",
    "sprints_router",
    "comments_router",
    "notifications_router",
    "activities_router",
]
