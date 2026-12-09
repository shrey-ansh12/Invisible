from sqlalchemy import (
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
from sqlalchemy.sql import func

from database import Base


class CharityEvent(Base):
    """Community and NGO-supported charity or volunteering event."""

    __tablename__ = "charity_events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    event_date = Column(Date, nullable=False, index=True)
    event_time = Column(String(50), nullable=False)
    location = Column(String(200), nullable=False)
    event_type = Column(String(80), nullable=False)
    cause = Column(String(150), nullable=False)
    organization_mode = Column(
        String(30),
        default="independent",
        server_default="independent",
        nullable=False,
    )
    partner_ngo_name = Column(String(150), nullable=True)
    status = Column(
        String(30),
        default="upcoming",
        server_default="upcoming",
        nullable=False,
        index=True,
    )
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    organizer = relationship("User")
    community_links = relationship(
        "CharityEventCommunity",
        back_populates="event",
        cascade="all, delete-orphan",
    )
    participants = relationship(
        "CharityEventParticipant",
        back_populates="event",
        cascade="all, delete-orphan",
    )


class CharityEventCommunity(Base):
    """Association between a charity event and collaborating communities."""

    __tablename__ = "charity_event_communities"
    __table_args__ = (
        UniqueConstraint(
            "event_id",
            "community_id",
            name="uq_charity_event_community",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(
        Integer,
        ForeignKey("charity_events.id"),
        nullable=False,
        index=True,
    )
    community_id = Column(
        Integer,
        ForeignKey("communities.id"),
        nullable=False,
        index=True,
    )
    added_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    event = relationship("CharityEvent", back_populates="community_links")
    community = relationship("Community")


class CharityEventParticipant(Base):
    """Volunteer/participant signup record for a charity event."""

    __tablename__ = "charity_event_participants"
    __table_args__ = (
        UniqueConstraint(
            "event_id",
            "user_id",
            name="uq_charity_event_participant_event_user",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(
        Integer,
        ForeignKey("charity_events.id"),
        nullable=False,
        index=True,
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )
    status = Column(
        String(20),
        default="joined",
        server_default="joined",
        nullable=False,
    )
    role = Column(String(60), nullable=True)
    joined_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    left_at = Column(DateTime(timezone=True), nullable=True)

    event = relationship("CharityEvent", back_populates="participants")
    user = relationship("User")
