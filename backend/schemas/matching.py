from pydantic import BaseModel, Field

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


class MatchingCommunitiesResponse(BaseModel):
    matching_enabled: bool
    message: str
    total: int
    limit: int
    offset: int
    recommendations: list[CommunityRecommendation]
