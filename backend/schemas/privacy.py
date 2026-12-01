from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from schemas.common import AvailabilityPreference


ConsentCategory = Literal[
    "essential_account",
    "interest_matching",
    "aggregated_insights",
]


class ConsentItemResponse(BaseModel):
    category: str
    is_required: bool
    granted: bool
    purpose: str
    granted_at: datetime | None = None
    withdrawn_at: datetime | None = None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ConsentAuditEntryResponse(BaseModel):
    id: int
    category: str
    action: str
    previous_granted: bool | None = None
    new_granted: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ConsentOverviewResponse(BaseModel):
    consents: list[ConsentItemResponse]
    note: str = (
        "Essential account processing is required while your account is active. "
        "Optional consents default to off and can be granted or withdrawn at any time."
    )


class ConsentUpdateRequest(BaseModel):
    essential_account: bool | None = Field(
        default=None,
        description="Required consent; cannot be withdrawn while account remains active",
    )
    interest_matching: bool | None = Field(
        default=None,
        description="Optional consent to use stated interests for explainable community matching",
    )
    aggregated_insights: bool | None = Field(
        default=None,
        description="Optional consent to include eligible anonymized counts in community insights",
    )


class PrivacyPreferenceResponse(BaseModel):
    default_checkin_private: bool
    allow_interest_matching: bool
    allow_aggregated_insights: bool
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PrivacyPreferenceUpdateRequest(BaseModel):
    default_checkin_private: bool | None = None
    allow_interest_matching: bool | None = None
    allow_aggregated_insights: bool | None = None


class AccountDeletionPolicyResponse(BaseModel):
    confirmation_required: str = "DELETE MY ACCOUNT"
    deleted_immediately: list[str]
    anonymized_and_retained: list[str]
    protected_community_records: list[str]
    access_revocation: str


class AccountDeleteRequest(BaseModel):
    confirm: bool = Field(
        description="Must be true to confirm account deletion",
    )
    confirmation_phrase: str = Field(
        description="Must exactly match 'DELETE MY ACCOUNT'",
    )


class AccountDeleteResponse(BaseModel):
    message: str
    account_revoked: bool
    deleted_immediately: list[str]
    anonymized_and_retained: list[str]
    protected_community_records: list[str]


class DataExportAccount(BaseModel):
    id: int
    email: str
    username: str
    is_active: bool
    is_admin: bool
    created_at: datetime | None = None


class DataExportProfile(BaseModel):
    display_name: str | None = None
    bio: str | None = None
    interests: str | None = None
    city: str | None = None
    availability: AvailabilityPreference | None = None

    model_config = ConfigDict(from_attributes=True)


class DataExportCheckIn(BaseModel):
    id: int
    mood: str | None = None
    interests: str | None = None
    connection_need: str | None = None
    is_private: bool
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class DataExportSupportRequest(BaseModel):
    id: int
    category: str | None = None
    description: str
    city: str | None = None
    is_anonymous: bool
    status: str
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class DataExportMembership(BaseModel):
    id: int
    community_id: int
    community_name: str | None = None
    status: str
    joined_at: datetime
    left_at: datetime | None = None


class DataExportResponse(BaseModel):
    exported_at: datetime
    account: DataExportAccount
    profile: DataExportProfile | None = None
    privacy_preferences: PrivacyPreferenceResponse
    consents: list[ConsentItemResponse]
    consent_history: list[ConsentAuditEntryResponse]
    check_ins: list[DataExportCheckIn]
    support_requests: list[DataExportSupportRequest]
    memberships: list[DataExportMembership]
