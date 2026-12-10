
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func, text

from database import Base


class Resource(Base):
    __tablename__ = "resources"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String, nullable=False)

    description = Column(Text, nullable=True)

    category = Column(String, nullable=True, index=True)

    city = Column(String, nullable=True, index=True)

    address = Column(String, nullable=True)

    contact_info = Column(String, nullable=True)

    website = Column(String, nullable=True)

    external_slug = Column(String(150), unique=True, nullable=True, index=True)

    source_type = Column(
        String(40),
        default="invisible_curated",
        server_default=text("'invisible_curated'"),
        nullable=False,
        index=True,
    )

    organization_kind = Column(String(60), nullable=True, index=True)

    source_url = Column(String(500), nullable=True)

    volunteer_info = Column(String(400), nullable=True)

    state_region = Column(String(100), nullable=True, index=True)

    country = Column(String(80), nullable=True, index=True)

    verification_status = Column(
        String(30),
        default="needs_verification",
        server_default=text("'needs_verification'"),
        nullable=False,
        index=True,
    )

    verified_at = Column(DateTime(timezone=True), nullable=True)

    is_official_partner = Column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False,
    )

    latitude = Column(Float, nullable=True)

    longitude = Column(Float, nullable=True)

    created_by = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)

    is_active = Column(Boolean, default=True, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    creator = relationship("User")
