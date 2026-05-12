import enum
from datetime import datetime, timezone

from sqlalchemy import DateTime, Enum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class IssueTypeEnum(str, enum.Enum):
    EPIC = "EPIC"
    FEATURE = "FEATURE"
    TASK = "TASK"
    BUG = "BUG"
    SUBTASK = "SUBTASK"


class StatusEnum(str, enum.Enum):
    TODO = "TODO"
    IN_PROGRESS = "IN_PROGRESS"
    SYSTEM_TEST = "SYSTEM_TEST"
    INTEGRATION_TEST = "INTEGRATION_TEST"
    READY_FOR_QA = "READY_FOR_QA"
    READY_FOR_PRODUCTION = "READY_FOR_PRODUCTION"
    PRODUCTION = "PRODUCTION"
    DONE = "DONE"


class PriorityEnum(str, enum.Enum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class SeverityEnum(str, enum.Enum):
    BLOCKER = "BLOCKER"
    CRITICAL = "CRITICAL"
    MAJOR = "MAJOR"
    MINOR = "MINOR"
    TRIVIAL = "TRIVIAL"


class EnvironmentEnum(str, enum.Enum):
    PROD = "PROD"
    QA = "QA"
    DEV = "DEV"
    STAGING = "STAGING"


class LinkTypeEnum(str, enum.Enum):
    BLOCKS = "BLOCKS"
    BLOCKED_BY = "BLOCKED_BY"
    RELATES_TO = "RELATES_TO"
    DUPLICATES = "DUPLICATES"
    DUPLICATED_BY = "DUPLICATED_BY"
    PARENT_OF = "PARENT_OF"
    CHILD_OF = "CHILD_OF"


class Issue(Base):
    __tablename__ = "issues"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    key: Mapped[str] = mapped_column(String(20), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    issue_type: Mapped[IssueTypeEnum] = mapped_column(Enum(IssueTypeEnum), nullable=False)
    status: Mapped[StatusEnum] = mapped_column(Enum(StatusEnum), default=StatusEnum.TODO, nullable=False)
    priority: Mapped[PriorityEnum] = mapped_column(Enum(PriorityEnum), default=PriorityEnum.MEDIUM, nullable=False)
    severity: Mapped[SeverityEnum | None] = mapped_column(Enum(SeverityEnum), nullable=True)
    environment: Mapped[EnvironmentEnum | None] = mapped_column(Enum(EnvironmentEnum), nullable=True)
    story_points: Mapped[float | None] = mapped_column(Float, nullable=True)
    labels: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    steps_to_reproduce: Mapped[str | None] = mapped_column(Text, nullable=True)

    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    assignee_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    reporter_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    sprint_id: Mapped[int | None] = mapped_column(ForeignKey("sprints.id", ondelete="SET NULL"), nullable=True)
    parent_id: Mapped[int | None] = mapped_column(ForeignKey("issues.id", ondelete="SET NULL"), nullable=True)

    order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    due_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    project: Mapped["Project"] = relationship("Project", back_populates="issues")
    assignee: Mapped["User | None"] = relationship("User", back_populates="assigned_issues", foreign_keys=[assignee_id])
    reporter: Mapped["User"] = relationship("User", back_populates="reported_issues", foreign_keys=[reporter_id])
    sprint: Mapped["Sprint | None"] = relationship("Sprint", back_populates="issues")
    parent: Mapped["Issue | None"] = relationship("Issue", remote_side="Issue.id", backref="children")
    comments: Mapped[list["Comment"]] = relationship("Comment", back_populates="issue", cascade="all, delete-orphan")

    outgoing_links: Mapped[list["IssueLink"]] = relationship(
        "IssueLink", back_populates="source", foreign_keys="IssueLink.source_id", cascade="all, delete-orphan"
    )
    incoming_links: Mapped[list["IssueLink"]] = relationship(
        "IssueLink", back_populates="target", foreign_keys="IssueLink.target_id", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Issue id={self.id} key={self.key} type={self.issue_type} status={self.status}>"


class IssueLink(Base):
    __tablename__ = "issue_links"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    source_id: Mapped[int] = mapped_column(ForeignKey("issues.id", ondelete="CASCADE"), nullable=False)
    target_id: Mapped[int] = mapped_column(ForeignKey("issues.id", ondelete="CASCADE"), nullable=False)
    link_type: Mapped[LinkTypeEnum] = mapped_column(Enum(LinkTypeEnum), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    source: Mapped[Issue] = relationship("Issue", back_populates="outgoing_links", foreign_keys=[source_id])
    target: Mapped[Issue] = relationship("Issue", back_populates="incoming_links", foreign_keys=[target_id])

    def __repr__(self) -> str:
        return f"<IssueLink {self.source_id} --{self.link_type}--> {self.target_id}>"


from app.models.project import Project  # noqa: E402, F811
from app.models.user import User  # noqa: E402, F811
from app.models.sprint import Sprint  # noqa: E402, F811
from app.models.comment import Comment  # noqa: E402
