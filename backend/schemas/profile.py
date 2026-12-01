from pydantic import BaseModel, Field, ConfigDict

from schemas.common import AvailabilityPreference


class ProfileUpdate(BaseModel):
    display_name: str | None = Field(default=None, max_length=50)
    bio: str | None = Field(default=None, max_length=500)
    interests: str | None = Field(default=None, max_length=1000)
    city: str | None = Field(default=None, max_length=100)
    availability: AvailabilityPreference | None = None


class ProfileResponse(BaseModel):
    id: int
    display_name: str | None
    bio: str | None
    interests: str | None
    city: str | None
    availability: AvailabilityPreference | None = None

    model_config = ConfigDict(from_attributes=True)