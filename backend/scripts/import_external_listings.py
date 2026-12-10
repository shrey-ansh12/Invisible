"""Idempotent importer for verified external public directory listings.

Usage (do NOT run against production without explicit review):
    python -m scripts.import_external_listings --file data/external_ncr_priority1.json --dry-run
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass, field
from datetime import datetime
import json
from pathlib import Path
import re
import sys
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator, model_validator
from sqlalchemy import func
from sqlalchemy.orm import Session

# Allow running directly as `python scripts/import_external_listings.py`
_BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from database import SessionLocal
from models.resource import Resource
from schemas.resource import VerificationStatus, _strip_optional, _validate_http_url

_SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class CuratedResourceProtectionError(RuntimeError):
    """Raised when an external import attempts to collide with or mutate a curated resource."""


class ExternalListingInput(BaseModel):
    """Strict input contract for verified external public directory entries."""

    external_slug: str = Field(min_length=3, max_length=150)
    name: str = Field(min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    category: str | None = Field(default=None, max_length=100)
    organization_kind: str | None = Field(default=None, max_length=60)
    city: str = Field(min_length=2, max_length=100)
    state_region: str | None = Field(default=None, max_length=100)
    country: str = Field(min_length=2, max_length=80)
    address: str | None = Field(default=None, max_length=255)
    contact_info: str | None = Field(default=None, max_length=255)
    website: str | None = Field(default=None, max_length=500)
    source_url: str = Field(min_length=10, max_length=500)
    source_type: Literal["external_public"] = "external_public"
    volunteer_info: str | None = Field(default=None, max_length=400)
    verification_status: VerificationStatus
    verified_at: datetime
    is_official_partner: Literal[False] = False
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)

    @field_validator("external_slug")
    @classmethod
    def validate_slug(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not _SLUG_RE.match(cleaned):
            raise ValueError(
                "external_slug must be lowercase alphanumeric hyphen-separated (e.g. 'in-up-noida-example')"
            )
        return cleaned

    @field_validator("name", "city", "country")
    @classmethod
    def validate_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Required text field cannot be blank")
        return cleaned

    @field_validator(
        "description",
        "category",
        "organization_kind",
        "state_region",
        "address",
        "contact_info",
        "volunteer_info",
    )
    @classmethod
    def clean_optional_fields(cls, value: str | None) -> str | None:
        return _strip_optional(value)

    @field_validator("website")
    @classmethod
    def validate_website_url(cls, value: str | None) -> str | None:
        return _validate_http_url(value, "Website")

    @field_validator("source_url")
    @classmethod
    def validate_source_url_required(cls, value: str) -> str:
        validated = _validate_http_url(value, "Source URL")
        if validated is None:
            raise ValueError("Source URL is required")
        return validated

    @model_validator(mode="after")
    def validate_coordinate_pair(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Latitude and longitude must both be provided or both be null")
        return self


@dataclass
class ImportSummary:
    total_records: int = 0
    created: int = 0
    updated: int = 0
    unchanged: int = 0
    skipped_curated: int = 0
    dry_run: bool = False
    actions: list[str] = field(default_factory=list)


def load_and_validate_listings(file_path: Path) -> list[ExternalListingInput]:
    """Load JSON listings and enforce strict schema + unique slugs within the file."""
    raw = json.loads(file_path.read_text(encoding="utf-8"))
    if not isinstance(raw, list):
        raise ValueError("Listings file must contain a JSON array")

    validated: list[ExternalListingInput] = []
    seen_slugs: set[str] = set()
    for idx, entry in enumerate(raw):
        item = ExternalListingInput.model_validate(entry)
        if item.external_slug in seen_slugs:
            raise ValueError(
                f"Duplicate external_slug '{item.external_slug}' found at index {idx}"
            )
        seen_slugs.add(item.external_slug)
        validated.append(item)
    return validated


def _normalize_dt(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value
    return value.replace(tzinfo=None)


_UPDATABLE_FIELDS = (
    "name",
    "description",
    "category",
    "organization_kind",
    "city",
    "state_region",
    "country",
    "address",
    "contact_info",
    "website",
    "source_url",
    "volunteer_info",
    "verification_status",
    "latitude",
    "longitude",
)


def import_external_listings(
    db: Session,
    listings: list[ExternalListingInput],
    dry_run: bool = False,
) -> ImportSummary:
    """Idempotently upsert external public listings while strictly protecting curated records."""
    summary = ImportSummary(total_records=len(listings), dry_run=dry_run)

    for item in listings:
        existing_by_slug = (
            db.query(Resource)
            .filter(Resource.external_slug == item.external_slug)
            .first()
        )

        if existing_by_slug is not None:
            if existing_by_slug.source_type != "external_public":
                raise CuratedResourceProtectionError(
                    f"Refusing to modify non-external curated resource id={existing_by_slug.id} "
                    f"matching external_slug='{item.external_slug}'"
                )

            changed = False
            for field_name in _UPDATABLE_FIELDS:
                new_val: Any = getattr(item, field_name)
                if getattr(existing_by_slug, field_name) != new_val:
                    setattr(existing_by_slug, field_name, new_val)
                    changed = True

            if _normalize_dt(existing_by_slug.verified_at) != _normalize_dt(item.verified_at):
                existing_by_slug.verified_at = item.verified_at
                changed = True

            # Preserve safety invariant: external listings stay is_official_partner=False
            if existing_by_slug.is_official_partner:
                existing_by_slug.is_official_partner = False
                changed = True

            if changed:
                summary.updated += 1
                summary.actions.append(f"UPDATE:{item.external_slug}")
            else:
                summary.unchanged += 1
                summary.actions.append(f"UNCHANGED:{item.external_slug}")
            continue

        # Protect pre-existing INVISIBLE curated resources that have matching (name, city)
        curated_collision = (
            db.query(Resource)
            .filter(
                Resource.source_type != "external_public",
                func.lower(Resource.name) == item.name.lower(),
                func.lower(func.coalesce(Resource.city, "")) == item.city.lower(),
            )
            .first()
        )
        if curated_collision is not None:
            summary.skipped_curated += 1
            summary.actions.append(
                f"SKIP_CURATED:{item.external_slug}:existing_id={curated_collision.id}"
            )
            continue

        new_resource = Resource(
            external_slug=item.external_slug,
            name=item.name,
            description=item.description,
            category=item.category,
            organization_kind=item.organization_kind,
            city=item.city,
            state_region=item.state_region,
            country=item.country,
            address=item.address,
            contact_info=item.contact_info,
            website=item.website,
            source_url=item.source_url,
            source_type="external_public",
            volunteer_info=item.volunteer_info,
            verification_status=item.verification_status,
            verified_at=item.verified_at,
            is_official_partner=False,
            latitude=item.latitude,
            longitude=item.longitude,
            created_by=None,
            is_active=True,
        )
        db.add(new_resource)
        summary.created += 1
        summary.actions.append(f"CREATE:{item.external_slug}")

    if dry_run:
        db.rollback()
    else:
        db.commit()

    return summary


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Validate and idempotently import verified external public listings."
    )
    parser.add_argument(
        "--file",
        type=Path,
        default=_BACKEND_DIR / "data" / "external_ncr_priority1.json",
        help="Path to the verified external listings JSON file.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate and compute diff without committing any changes to the database.",
    )
    args = parser.parse_args(argv)

    listings = load_and_validate_listings(args.file)
    db = SessionLocal()
    try:
        result = import_external_listings(db, listings, dry_run=args.dry_run)
    finally:
        db.close()

    print(
        json.dumps(
            {
                "dry_run": result.dry_run,
                "total_records": result.total_records,
                "created": result.created,
                "updated": result.updated,
                "unchanged": result.unchanged,
                "skipped_curated": result.skipped_curated,
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
