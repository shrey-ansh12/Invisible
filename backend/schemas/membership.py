from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict


class MembershipResponse(BaseModel):
    id: int
    user_id: int
    community_id: int
    status: str
    joined_at: datetime
    left_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class CommunitySummary(BaseModel):
    id: int
    name: str
    category: str | None = None
    city: str | None = None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class MyMembershipResponse(BaseModel):
    id: int
    community_id: int
    status: str
    joined_at: datetime
    left_at: datetime | None = None
    community: CommunitySummary

    model_config = ConfigDict(from_attributes=True)


class CommunityMemberView(BaseModel):
    membership_id: int
    user_id: int
    username: str
    display_name: str | None = None
    status: str
    joined_at: datetime
    left_at: datetime | None = None


MembershipStatusFilter = Literal["active", "left", "all"]
