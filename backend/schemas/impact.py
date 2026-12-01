from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ParticipationCreate(BaseModel):
    user_id: int = Field(gt=0)
    community_id: int = Field(gt=0)
    activity_title: str = Field(min_length=3, max_length=150)
    activity_date: date
    notes: str | None = Field(default=None, max_length=500)

    @field_validator("activity_title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if len(cleaned) < 3:
            raise ValueError("Activity title must contain at least 3 non-whitespace characters")
        return cleaned

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ParticipationResponse(BaseModel):
    id: int
    user_id: int
    community_id: int
    recorded_by: int
    activity_title: str
    activity_date: date
    notes: str | None = None
    user_confirmed: bool
    confirmed_at: datetime | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SupportRequestFulfillRequest(BaseModel):
    fulfillment_note: str = Field(min_length=5, max_length=1000)
    fulfilled_community_id: int | None = Field(default=None, gt=0)

    @field_validator("fulfillment_note")
    @classmethod
    def validate_note(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise ValueError("Fulfillment note must contain at least 5 non-whitespace characters")
        return cleaned


class SupportRequestFulfillmentDecisionRequest(BaseModel):
    confirmed: bool
    note: str | None = Field(default=None, max_length=1000)

    @field_validator("note")
    @classmethod
    def clean_decision_note(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class SupportRequestFulfillmentResponse(BaseModel):
    id: int
    status: str
    fulfilled_community_id: int | None = None
    fulfillment_note: str | None = None
    user_confirmed_fulfillment: bool
    fulfilled_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class SignupMetrics(BaseModel):
    active_registered_users: int
    total_registered_accounts: int


class MembershipMetrics(BaseModel):
    active_memberships: int
    total_membership_records: int


class MatchMetrics(BaseModel):
    recommendations_generated: int
    unique_user_community_matches: int
    unique_users_matched: int
    total_recommendation_deliveries: int


class ParticipationMetrics(BaseModel):
    confirmed_participations: int
    pending_confirmation_records: int
    unique_confirmed_participants: int


class FulfillmentMetrics(BaseModel):
    confirmed_fulfilled_requests: int
    pending_confirmation_fulfilled_requests: int
    open_support_requests: int


class ImpactSummaryResponse(BaseModel):
    signups: SignupMetrics
    memberships: MembershipMetrics
    matches: MatchMetrics
    participation: ParticipationMetrics
    fulfilled_requests: FulfillmentMetrics
    methodology_note: str
