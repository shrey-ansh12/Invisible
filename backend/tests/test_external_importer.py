import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from models.resource import Resource
from scripts.import_external_listings import (
    CuratedResourceProtectionError,
    ExternalListingInput,
    import_external_listings,
    load_and_validate_listings,
)

PILOT_JSON_PATH = (
    Path(__file__).resolve().parent.parent / "data" / "external_ncr_priority1.json"
)


def test_priority1_pilot_json_valid_and_exact_counts():
    listings = load_and_validate_listings(PILOT_JSON_PATH)
    assert len(listings) == 14

    cities = {item.city for item in listings}
    assert cities == {"Greater Noida", "Noida"}

    verified_count = sum(1 for item in listings if item.verification_status == "verified")
    partial_count = sum(1 for item in listings if item.verification_status == "partial")
    assert verified_count == 11
    assert partial_count == 3

    for item in listings:
        assert item.source_type == "external_public"
        assert item.is_official_partner is False
        assert item.country == "India"
        assert item.state_region == "Uttar Pradesh"
        assert item.source_url.startswith(("http://", "https://"))

    # Confirm excluded unverified entities remain absent
    lowered_names = " ".join(item.name.lower() for item in listings)
    assert "bhavishya" not in lowered_names
    assert "greater noida reads" not in lowered_names
    assert "pathik" not in lowered_names


def test_importer_validation_and_duplicate_slug_rejection(tmp_path):
    # Reject is_official_partner=True
    with pytest.raises(ValidationError):
        ExternalListingInput.model_validate(
            {
                "external_slug": "in-up-noida-bad-partner",
                "name": "Bad Partner Org",
                "city": "Noida",
                "country": "India",
                "source_url": "https://example.org",
                "source_type": "external_public",
                "verification_status": "verified",
                "verified_at": "2026-12-10T00:00:00Z",
                "is_official_partner": True,
            }
        )

    # Reject source_type='invisible_curated'
    with pytest.raises(ValidationError):
        ExternalListingInput.model_validate(
            {
                "external_slug": "in-up-noida-bad-source",
                "name": "Wrong Source Org",
                "city": "Noida",
                "country": "India",
                "source_url": "https://example.org",
                "source_type": "invisible_curated",
                "verification_status": "verified",
                "verified_at": "2026-12-10T00:00:00Z",
                "is_official_partner": False,
            }
        )

    # Reject invalid URL / half coordinates
    with pytest.raises(ValidationError):
        ExternalListingInput.model_validate(
            {
                "external_slug": "in-up-noida-half-coords",
                "name": "Half Coords Org",
                "city": "Noida",
                "country": "India",
                "source_url": "https://example.org",
                "verification_status": "partial",
                "verified_at": "2026-12-10T00:00:00Z",
                "latitude": 28.5355,
            }
        )

    # Reject duplicate external_slug inside JSON file
    dup_file = tmp_path / "dup.json"
    sample = {
        "external_slug": "in-up-noida-dup",
        "name": "Duplicate One",
        "city": "Noida",
        "country": "India",
        "source_url": "https://example.org",
        "source_type": "external_public",
        "verification_status": "verified",
        "verified_at": "2026-12-10T00:00:00Z",
        "is_official_partner": False,
    }
    dup_file.write_text(json.dumps([sample, {**sample, "name": "Duplicate Two"}]), encoding="utf-8")
    with pytest.raises(ValueError, match="Duplicate external_slug"):
        load_and_validate_listings(dup_file)


def test_importer_dry_run_idempotency_and_curated_protection(db_session):
    # Seed an existing INVISIBLE curated resource first
    curated = Resource(
        name="Noida Public Library (Noida Lok Manch)",
        description="Hand-curated internal Support Hub entry",
        category="Support Hub",
        city="Noida",
        source_type="invisible_curated",
        is_official_partner=False,
        is_active=True,
    )
    db_session.add(curated)
    db_session.commit()
    curated_id = curated.id

    listings = load_and_validate_listings(PILOT_JSON_PATH)

    # 1. Dry-run writes zero rows to the database
    dry = import_external_listings(db_session, listings, dry_run=True)
    assert dry.dry_run is True
    assert dry.total_records == 14
    assert dry.created == 13
    assert dry.skipped_curated == 1
    assert db_session.query(Resource).count() == 1

    # 2. Live import creates 13 external listings and protects curated collision
    first_run = import_external_listings(db_session, listings, dry_run=False)
    assert first_run.created == 13
    assert first_run.skipped_curated == 1
    assert db_session.query(Resource).count() == 14

    # Confirm curated record was completely untouched
    db_curated = db_session.query(Resource).filter(Resource.id == curated_id).first()
    assert db_curated.source_type == "invisible_curated"
    assert db_curated.description == "Hand-curated internal Support Hub entry"
    assert db_curated.external_slug is None

    # 3. Second import is idempotent (0 created, 0 updated, 13 unchanged, 1 skipped_curated)
    second_run = import_external_listings(db_session, listings, dry_run=False)
    assert second_run.created == 0
    assert second_run.updated == 0
    assert second_run.unchanged == 13
    assert second_run.skipped_curated == 1
    assert db_session.query(Resource).count() == 14

    # 4. Updating a field on one external listing updates cleanly without duplicating
    modified = [item.model_copy() for item in listings]
    modified[0].address = "Updated Block D Address, Chipyana Khurd, UP 201308"
    third_run = import_external_listings(db_session, modified, dry_run=False)
    assert third_run.updated == 1
    assert third_run.unchanged == 12
    assert db_session.query(Resource).count() == 14

    # 5. Direct slug collision with a non-external curated resource raises protection error
    curated.external_slug = "in-up-noida-curated-collision"
    db_session.commit()
    bad_collision = ExternalListingInput.model_validate(
        {
            "external_slug": "in-up-noida-curated-collision",
            "name": "External Trying To Overwrite Curated",
            "city": "Noida",
            "country": "India",
            "source_url": "https://example.org",
            "source_type": "external_public",
            "verification_status": "verified",
            "verified_at": "2026-12-10T00:00:00Z",
            "is_official_partner": False,
        }
    )
    with pytest.raises(CuratedResourceProtectionError):
        import_external_listings(db_session, [bad_collision], dry_run=True)
