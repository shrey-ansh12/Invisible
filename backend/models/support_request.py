
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func, text

from database import Base


class SupportRequest(Base):
    __tablename__ = "support_requests"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    category = Column(String, nullable=True)

    description = Column(Text, nullable=False)

    city = Column(String, nullable=True)

    is_anonymous = Column(Boolean, default=True, nullable=False)

    status = Column(String, default="open", nullable=False)

    fulfilled_at = Column(DateTime(timezone=True), nullable=True)

    fulfilled_community_id = Column(
        Integer, ForeignKey("communities.id"), nullable=True, index=True
    )

    fulfillment_note = Column(Text, nullable=True)

    user_confirmed_fulfillment = Column(
        Boolean, default=False, server_default=text("false"), nullable=False
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())
