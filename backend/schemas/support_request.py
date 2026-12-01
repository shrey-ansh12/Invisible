from pydantic import BaseModel, Field


class SupportRequestCreate(BaseModel):
    category: str | None = Field(default=None, max_length=100)
    description: str = Field(min_length=10, max_length=1000)
    city: str | None = Field(default=None, max_length=100)
    is_anonymous: bool = True


class SupportRequestResponse(BaseModel):
    id: int
    category: str | None
    description: str
    city: str | None
    is_anonymous: bool
    status: str

    model_config = {
        "from_attributes": True
    }