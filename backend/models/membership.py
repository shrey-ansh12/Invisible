from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from database import Base


class CommunityMembership(Base):
    __tablename__ = "community_memberships"
    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "community_id",
            name="uq_community_membership_user_community",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    community_id = Column(Integer, ForeignKey("communities.id"), nullable=False, index=True)

    status = Column(String, default="active", server_default="active", nullable=False)

    joined_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    left_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User")
    community = relationship("Community")
