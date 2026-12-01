from pydantic import BaseModel, Field, ConfigDict

from schemas.common import AvailabilityPreference


class CommunityCreate(BaseModel):
    name: str = Field(min_length=3, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    category: str | None = Field(default=None, max_length=100)
    city: str | None = Field(default=None, max_length=100)
    availability: AvailabilityPreference | None = None

class CommunityUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=3, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    category: str | None = Field(default=None, max_length=100)
    city: str | None = Field(default=None, max_length=100)
    availability: AvailabilityPreference | None = None

class CommunityResponse(BaseModel):
    id: int
    name: str
    description: str | None
    category: str | None
    city: str | None
    availability: AvailabilityPreference | None = None
    created_by: int | None = None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)