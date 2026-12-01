from pydantic import BaseModel, Field


class CheckInCreate(BaseModel):
    mood: str | None = Field(default=None, max_length=50)
    interests: str | None = Field(default=None, max_length=1000)
    connection_need: str | None = Field(default=None, max_length=500)
    is_private: bool | None = None


class CheckInResponse(BaseModel):
    id: int
    mood: str | None
    interests: str | None
    connection_need: str | None
    is_private: bool

    model_config = {
        "from_attributes": True
    }