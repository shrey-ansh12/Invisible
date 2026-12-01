from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func, text

from database import Base


class MatchEvent(Base):
    """Records unique (user, community) recommendation matches without view-count inflation."""

    __tablename__ = "match_events"
    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "community_id",
            name="uq_match_event_user_community",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    community_id = Column(Integer, ForeignKey("communities.id"), nullable=False, index=True)
    relevance_score = Column(Integer, nullable=False)
    times_recommended = Column(Integer, default=1, server_default=text("1"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    last_matched_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user = relationship("User")
    community = relationship("Community")


class ParticipationRecord(Base):
    """Records confirmed or pending real community attendance/participation."""

    __tablename__ = "participation_records"
    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "community_id",
            "activity_title",
            "activity_date",
            name="uq_participation_user_comm_activity_date",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    community_id = Column(Integer, ForeignKey("communities.id"), nullable=False, index=True)
    recorded_by = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    activity_title = Column(String, nullable=False)
    activity_date = Column(Date, nullable=False)
    notes = Column(Text, nullable=True)
    user_confirmed = Column(Boolean, default=False, server_default=text("false"), nullable=False)
    confirmed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    recorder = relationship("User", foreign_keys=[recorded_by])
    community = relationship("Community")
