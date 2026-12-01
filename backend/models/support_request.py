
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func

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

    created_at = Column(DateTime(timezone=True), server_default=func.now())
