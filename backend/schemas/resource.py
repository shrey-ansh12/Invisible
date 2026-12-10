from datetime import datetime
from typing import Literal
from urllib.parse import urlparse

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

ResourceSourceType = Literal["external_public", "invisible_curated"]
VerificationStatus = Literal["verified", "partial", "needs_verification"]


def _strip_optional(value: str | None) -> str | None:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


def _validate_http_url(value: str | None, field_name: str = "Website") -> str | None:
    cleaned = _strip_optional(value)
    if cleaned is None:
        return None
    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError(f"{field_name} must be a valid http:// or https:// URL")
    return cleaned


class ResourceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    category: str | None = Field(default=None, max_length=100)
    city: str | None = Field(default=None, max_length=100)
    address: str | None = Field(default=None, max_length=255)
    contact_info: str | None = Field(default=None, max_length=255)
    website: str | None = Field(default=None, max_length=500)
    external_slug: str | None = Field(default=None, max_length=150)
    source_type: ResourceSourceType = "invisible_curated"
    organization_kind: str | None = Field(default=None, max_length=60)
    source_url: str | None = Field(default=None, max_length=500)
    volunteer_info: str | None = Field(default=None, max_length=400)
    state_region: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=80)
    verification_status: VerificationStatus = "needs_verification"
    verified_at: datetime | None = None
    is_official_partner: bool = False
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        stripped = value.strip()
        if len(stripped) < 2:
            raise ValueError("Resource name must contain at least 2 non-whitespace characters")
        return stripped

    @field_validator(
        "description",
        "category",
        "city",
        "address",
        "contact_info",
        "external_slug",
        "organization_kind",
        "volunteer_info",
        "state_region",
        "country",
    )
    @classmethod
    def normalize_optional_strings(cls, value: str | None) -> str | None:
        return _strip_optional(value)

    @field_validator("website")
    @classmethod
    def validate_website(cls, value: str | None) -> str | None:
        return _validate_http_url(value, "Website")

    @field_validator("source_url")
    @classmethod
    def validate_source_url(cls, value: str | None) -> str | None:
        return _validate_http_url(value, "Source URL")

    @model_validator(mode="after")
    def validate_coordinates_pair(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Latitude and longitude must both be provided or both be omitted")
        return self


class ResourceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    category: str | None = Field(default=None, max_length=100)
    city: str | None = Field(default=None, max_length=100)
    address: str | None = Field(default=None, max_length=255)
    contact_info: str | None = Field(default=None, max_length=255)
    website: str | None = Field(default=None, max_length=500)
    external_slug: str | None = Field(default=None, max_length=150)
    source_type: ResourceSourceType | None = None
    organization_kind: str | None = Field(default=None, max_length=60)
    source_url: str | None = Field(default=None, max_length=500)
    volunteer_info: str | None = Field(default=None, max_length=400)
    state_region: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=80)
    verification_status: VerificationStatus | None = None
    verified_at: datetime | None = None
    is_official_partner: bool | None = None
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if len(stripped) < 2:
            raise ValueError("Resource name must contain at least 2 non-whitespace characters")
        return stripped

    @field_validator(
        "description",
        "category",
        "city",
        "address",
        "contact_info",
        "external_slug",
        "organization_kind",
        "volunteer_info",
        "state_region",
        "country",
    )
    @classmethod
    def normalize_optional_strings(cls, value: str | None) -> str | None:
        return _strip_optional(value)

    @field_validator("website")
    @classmethod
    def validate_website(cls, value: str | None) -> str | None:
        return _validate_http_url(value, "Website")

    @field_validator("source_url")
    @classmethod
    def validate_source_url(cls, value: str | None) -> str | None:
        return _validate_http_url(value, "Source URL")

    @model_validator(mode="after")
    def validate_coordinates_pair(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Latitude and longitude must both be provided or both be omitted")
        return self


class ResourceResponse(BaseModel):
    id: int
    name: str
    description: str | None
    category: str | None
    city: str | None
    address: str | None
    contact_info: str | None
    website: str | None
    external_slug: str | None = None
    source_type: str = "invisible_curated"
    organization_kind: str | None = None
    source_url: str | None = None
    volunteer_info: str | None = None
    state_region: str | None = None
    country: str | None = None
    verification_status: str = "needs_verification"
    verified_at: datetime | None = None
    is_official_partner: bool = False
    latitude: float | None = None
    longitude: float | None = None
    created_by: int | None = None
    is_active: bool
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
