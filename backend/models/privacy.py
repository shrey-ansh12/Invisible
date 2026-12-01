from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func, text

from database import Base


class UserConsent(Base):
    __tablename__ = "user_consents"
    __table_args__ = (
        UniqueConstraint("user_id", "category", name="uq_user_consent_user_category"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    category = Column(String, nullable=False)
    granted = Column(Boolean, nullable=False)
    purpose = Column(Text, nullable=False)
    is_required = Column(Boolean, default=False, server_default=text("false"), nullable=False)
    granted_at = Column(DateTime(timezone=True), nullable=True)
    withdrawn_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user = relationship("User")


class ConsentAuditLog(Base):
    __tablename__ = "consent_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    category = Column(String, nullable=False)
    action = Column(String, nullable=False)
    previous_granted = Column(Boolean, nullable=True)
    new_granted = Column(Boolean, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user = relationship("User")


class PrivacyPreference(Base):
    __tablename__ = "privacy_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    default_checkin_private = Column(
        Boolean, default=True, server_default=text("true"), nullable=False
    )
    allow_interest_matching = Column(
        Boolean, default=False, server_default=text("false"), nullable=False
    )
    allow_aggregated_insights = Column(
        Boolean, default=False, server_default=text("false"), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user = relationship("User")
