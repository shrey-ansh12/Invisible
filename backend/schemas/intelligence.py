from typing import Literal

from pydantic import BaseModel


DemandLevel = Literal["moderate", "high", "very_high"]
OpportunityType = Literal["missing_community", "underserved_capacity"]


class ConnectionGapItem(BaseModel):
    city: str
    category: str
    demand_band: str
    demand_level: DemandLevel
    active_communities_available: int
    unmet_gap: bool


class ConnectionGapsResponse(BaseModel):
    min_cohort_threshold: int
    suppressed_cohorts_count: int
    privacy_notice: str
    gaps: list[ConnectionGapItem]


class CommunityOpportunityItem(BaseModel):
    city: str
    category: str
    demand_band: str
    demand_level: DemandLevel
    active_communities_count: int
    opportunity_type: OpportunityType
    suggested_community_name: str
    action_recommendation: str


class OpportunityRadarResponse(BaseModel):
    min_cohort_threshold: int
    suppressed_cohorts_count: int
    privacy_notice: str
    opportunities: list[CommunityOpportunityItem]
