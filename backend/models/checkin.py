
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.sql import func

from database import Base


class CheckIn(Base):
    __tablename__ = "check_ins"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    mood = Column(String, nullable=True)

    interests = Column(Text, nullable=True)

    connection_need = Column(Text, nullable=True)

    is_private = Column(String, default="private")

    created_at = Column(DateTime(timezone=True), server_default=func.now())
