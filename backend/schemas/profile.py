from pydantic import BaseModel, Field, ConfigDict


class ProfileUpdate(BaseModel):
    display_name: str | None = Field(default=None, max_length=50)
    bio: str | None = Field(default=None, max_length=500)
    interests: str | None = None
    city: str | None = Field(default=None, max_length=100)


class ProfileResponse(BaseModel):
    id: int
    display_name: str | None
    bio: str | None
    interests: str | None
    city: str | None

    model_config = ConfigDict(from_attributes=True)