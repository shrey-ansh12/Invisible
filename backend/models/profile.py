
from sqlalchemy import Column, Integer, JSON, String, Text, ForeignKey
from sqlalchemy.orm import relationship

from database import Base


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)

    display_name = Column(String, nullable=True)

    bio = Column(Text, nullable=True)

    interests = Column(Text, nullable=True)

    city = Column(String, nullable=True)

    availability = Column(JSON, nullable=True)

    user = relationship("User")
