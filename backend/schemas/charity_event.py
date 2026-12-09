from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

OrganizationMode = Literal["independent", "collaborative"]
CharityEventStatus = Literal["upcoming", "completed", "cancelled"]


def _clean_optional_str(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


class CharityEventCreate(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    event_date: date
    event_time: str = Field(min_length=1, max_length=50)
    location: str = Field(min_length=2, max_length=200)
    event_type: str = Field(min_length=2, max_length=80)
    cause: str = Field(min_length=2, max_length=150)
    organization_mode: OrganizationMode = "independent"
    partner_ngo_name: str | None = Field(default=None, max_length=150)
    community_ids: list[int] = Field(default_factory=list)

    @field_validator("title", "event_time", "location", "event_type", "cause")
    @classmethod
    def strip_required_strings(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned

    @field_validator("description", "partner_ngo_name")
    @classmethod
    def strip_optional_strings(cls, value: str | None) -> str | None:
        return _clean_optional_str(value)

    @field_validator("community_ids")
    @classmethod
    def deduplicate_community_ids(cls, value: list[int]) -> list[int]:
        seen: set[int] = set()
        unique: list[int] = []
        for cid in value:
            if cid <= 0:
                raise ValueError("Community IDs must be positive integers")
            if cid not in seen:
                seen.add(cid)
                unique.append(cid)
        return unique

    @model_validator(mode="after")
    def validate_collaboration_fields(self):
        if self.organization_mode == "collaborative":
            if not self.partner_ngo_name and not self.community_ids:
                raise ValueError(
                    "Collaborative events require at least one collaborating community or partner NGO"
                )
        else:
            self.partner_ngo_name = None
            self.community_ids = []
        return self


class CharityEventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    event_date: date | None = None
    event_time: str | None = Field(default=None, min_length=1, max_length=50)
    location: str | None = Field(default=None, min_length=2, max_length=200)
    event_type: str | None = Field(default=None, min_length=2, max_length=80)
    cause: str | None = Field(default=None, min_length=2, max_length=150)
    organization_mode: OrganizationMode | None = None
    partner_ngo_name: str | None = Field(default=None, max_length=150)
    community_ids: list[int] | None = None
    status: CharityEventStatus | None = None

    @field_validator("title", "event_time", "location", "event_type", "cause")
    @classmethod
    def strip_optional_required_strings(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned

    @field_validator("description", "partner_ngo_name")
    @classmethod
    def strip_nullable_strings(cls, value: str | None) -> str | None:
        return _clean_optional_str(value)

    @field_validator("community_ids")
    @classmethod
    def deduplicate_community_ids(cls, value: list[int] | None) -> list[int] | None:
        if value is None:
            return None
        seen: set[int] = set()
        unique: list[int] = []
        for cid in value:
            if cid <= 0:
                raise ValueError("Community IDs must be positive integers")
            if cid not in seen:
                seen.add(cid)
                unique.append(cid)
        return unique


class CollaboratingCommunityView(BaseModel):
    id: int
    name: str
    category: str | None = None
    city: str | None = None

    model_config = ConfigDict(from_attributes=True)


class CharityEventJoinRequest(BaseModel):
    role: str | None = Field(default=None, max_length=60)

    @field_validator("role")
    @classmethod
    def strip_role(cls, value: str | None) -> str | None:
        return _clean_optional_str(value)


class CharityEventParticipantView(BaseModel):
    participant_id: int
    user_id: int
    username: str
    display_name: str | None = None
    role: str | None = None
    status: str
    joined_at: datetime
    left_at: datetime | None = None


class CharityEventResponse(BaseModel):
    id: int
    title: str
    description: str | None = None
    event_date: date
    event_time: str
    location: str
    event_type: str
    cause: str
    organization_mode: OrganizationMode
    partner_ngo_name: str | None = None
    status: CharityEventStatus
    created_by: int
    organizer_username: str
    participant_count: int
    is_joined: bool = False
    collaborating_communities: list[CollaboratingCommunityView] = Field(
        default_factory=list
    )
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
