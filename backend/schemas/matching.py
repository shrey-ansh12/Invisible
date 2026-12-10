from datetime import date

from pydantic import BaseModel, Field

from schemas.charity_event import OrganizationMode
from schemas.common import AvailabilityPreference


class CommunityRecommendation(BaseModel):
    community_id: int
    name: str
    description: str | None = None
    category: str | None = None
    city: str | None = None
    availability: AvailabilityPreference | None = None
    relevance_score: int = Field(ge=0, le=100)
    match_reasons: list[str]


class EventRecommendation(BaseModel):
    event_id: int
    title: str
    description: str | None = None
    event_date: date
    event_time: str
    location: str
    event_type: str
    cause: str
    organization_mode: OrganizationMode
    partner_ngo_name: str | None = None
    participant_count: int = 0
    is_joined: bool = False
    relevance_score: int = Field(ge=0, le=100)
    match_reasons: list[str]


class MatchingCommunitiesResponse(BaseModel):
    matching_enabled: bool
    message: str
    total: int
    limit: int
    offset: int
    recommendations: list[CommunityRecommendation]
    recommended_events: list[EventRecommendation] = Field(default_factory=list)
