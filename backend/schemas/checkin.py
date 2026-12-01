from pydantic import BaseModel, Field


class CheckInCreate(BaseModel):
    mood: str | None = Field(default=None, max_length=50)
    interests: str | None = None
    connection_need: str | None = Field(default=None, max_length=500)
    is_private: bool = True


class CheckInResponse(BaseModel):
    id: int
    mood: str | None
    interests: str | None
    connection_need: str | None
    is_private: bool

    model_config = {
        "from_attributes": True
    }