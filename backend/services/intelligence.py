from collections import defaultdict
import re

from sqlalchemy.orm import Session

import core.config as app_config
from models.checkin import CheckIn
from models.community import Community
from models.privacy import PrivacyPreference, UserConsent
from models.profile import Profile
from models.support_request import SupportRequest
from models.user import User
from schemas.intelligence import (
    CommunityOpportunityItem,
    ConnectionGapItem,
    ConnectionGapsResponse,
    OpportunityRadarResponse,
)

_PRIVACY_NOTICE = (
    "Aggregates include only explicitly consented users (allow_aggregated_insights=True) "
    "and public check-ins (is_private=False). Cohorts below the minimum k-anonymity "
    "threshold are suppressed, and exact participant counts are withheld."
)


def _norm_label(raw: str | None, fallback: str) -> tuple[str, str]:
    if not raw:
        return fallback.lower(), fallback
    cleaned = " ".join(raw.strip().split())
    if not cleaned:
        return fallback.lower(), fallback
    return cleaned.lower(), cleaned.title()


def _split_categories(raw: str | None) -> list[tuple[str, str]]:
    if not raw:
        return []
    seen: dict[str, str] = {}
    for part in re.split(r"[,;|\n]+", raw):
        cleaned = " ".join(part.strip().split())
        if not cleaned:
            continue
        key = cleaned.lower()
        if key not in seen:
            seen[key] = cleaned.title()
    return list(seen.items())


def _bucket_demand(count: int, k: int) -> tuple[str, str]:
    if count < 2 * k:
        return f"{k}-{2 * k - 1}", "moderate"
    if count < 4 * k:
        return f"{2 * k}-{4 * k - 1}", "high"
    return f"{4 * k}+", "very_high"


def _compute_cohorts(db: Session, min_cohort_size: int) -> tuple[list[dict], int]:
    """Aggregate consented, non-private demand signals into (city, category) cohorts."""
    eligible_user_ids = {
        row[0]
        for row in db.query(User.id)
        .join(PrivacyPreference, PrivacyPreference.user_id == User.id)
        .join(UserConsent, UserConsent.user_id == User.id)
        .filter(
            User.is_active == True,
            User.deleted_at.is_(None),
            PrivacyPreference.allow_aggregated_insights == True,
            UserConsent.category == "aggregated_insights",
            UserConsent.granted == True,
        )
        .all()
    }

    if not eligible_user_ids:
        return [], 0

    user_cities = {
        row[0]: row[1]
        for row in db.query(Profile.user_id, Profile.city)
        .filter(Profile.user_id.in_(eligible_user_ids))
        .all()
    }

    # Map (city_key, cat_key) -> {"city": display, "category": display, "users": set[int]}
    cohorts: dict[tuple[str, str], dict] = {}

    def _add_signal(city_key: str, city_disp: str, cat_key: str, cat_disp: str, uid: int) -> None:
        bucket_key = (city_key, cat_key)
        entry = cohorts.get(bucket_key)
        if entry is None:
            entry = {
                "city": city_disp,
                "category": cat_disp,
                "users": set(),
            }
            cohorts[bucket_key] = entry
        entry["users"].add(uid)

    # 1. Public check-ins ONLY (never private check-ins)
    public_checkins = (
        db.query(CheckIn.user_id, CheckIn.interests)
        .filter(
            CheckIn.user_id.in_(eligible_user_ids),
            CheckIn.is_private == False,
        )
        .all()
    )
    for uid, interests in public_checkins:
        city_key, city_disp = _norm_label(user_cities.get(uid), "Unspecified")
        for cat_key, cat_disp in _split_categories(interests):
            _add_signal(city_key, city_disp, cat_key, cat_disp, uid)

    # 2. Open support requests (never reading description or exposing identity)
    open_requests = (
        db.query(SupportRequest.user_id, SupportRequest.city, SupportRequest.category)
        .filter(
            SupportRequest.user_id.in_(eligible_user_ids),
            SupportRequest.status == "open",
        )
        .all()
    )
    for uid, req_city, req_category in open_requests:
        fallback_city = req_city if (req_city and req_city.strip()) else user_cities.get(uid)
        city_key, city_disp = _norm_label(fallback_city, "Unspecified")
        cat_key, cat_disp = _norm_label(req_category, "General")
        _add_signal(city_key, city_disp, cat_key, cat_disp, uid)

    # Active community supply counts by (city_key, cat_key)
    supply_counts: dict[tuple[str, str], int] = defaultdict(int)
    active_communities = (
        db.query(Community.city, Community.category)
        .filter(Community.is_active == True)
        .all()
    )
    for comm_city, comm_cat in active_communities:
        c_key, _ = _norm_label(comm_city, "Unspecified")
        cat_key, _ = _norm_label(comm_cat, "General")
        supply_counts[(c_key, cat_key)] += 1

    unsuppressed: list[dict] = []
    suppressed_count = 0

    for (city_key, cat_key), data in sorted(cohorts.items()):
        participant_count = len(data["users"])
        if participant_count < min_cohort_size:
            suppressed_count += 1
            continue

        demand_band, demand_level = _bucket_demand(participant_count, min_cohort_size)
        active_supply = supply_counts.get((city_key, cat_key), 0)
        unsuppressed.append(
            {
                "city_key": city_key,
                "city": data["city"],
                "category": data["category"],
                "participant_count": participant_count,
                "demand_band": demand_band,
                "demand_level": demand_level,
                "active_supply": active_supply,
            }
        )

    # Sort highest demand level first, then alphabetically by city/category
    unsuppressed.sort(
        key=lambda item: (-item["participant_count"], item["city"], item["category"])
    )
    return unsuppressed, suppressed_count


def get_connection_gaps(
    db: Session,
    min_cohort_size: int | None = None,
) -> ConnectionGapsResponse:
    """Return k-anonymized connection demand cohorts across categories and cities."""
    k = min_cohort_size if min_cohort_size is not None else app_config.AGGREGATION_MIN_COHORT_SIZE
    cohorts, suppressed_count = _compute_cohorts(db, k)

    gaps = [
        ConnectionGapItem(
            city=item["city"],
            category=item["category"],
            demand_band=item["demand_band"],
            demand_level=item["demand_level"],
            active_communities_available=item["active_supply"],
            unmet_gap=(
                item["active_supply"] == 0
                or (item["participant_count"] >= 2 * k and item["active_supply"] <= 1)
            ),
        )
        for item in cohorts
    ]

    return ConnectionGapsResponse(
        min_cohort_threshold=k,
        suppressed_cohorts_count=suppressed_count,
        privacy_notice=_PRIVACY_NOTICE,
        gaps=gaps,
    )


def get_opportunity_radar(
    db: Session,
    min_cohort_size: int | None = None,
) -> OpportunityRadarResponse:
    """Identify underserved (city, category) gaps and generate community creation suggestions."""
    k = min_cohort_size if min_cohort_size is not None else app_config.AGGREGATION_MIN_COHORT_SIZE
    cohorts, suppressed_count = _compute_cohorts(db, k)

    opportunities: list[CommunityOpportunityItem] = []
    for item in cohorts:
        supply = item["active_supply"]
        if supply == 0:
            opp_type = "missing_community"
        elif item["participant_count"] >= 2 * k and supply <= 1:
            opp_type = "underserved_capacity"
        else:
            continue

        if item["city_key"] == "unspecified":
            suggested_name = f"Open {item['category']} Circle"
            location_phrase = "online or flexible locations"
        else:
            suggested_name = f"{item['city']} {item['category']} Circle"
            location_phrase = item["city"]

        opportunities.append(
            CommunityOpportunityItem(
                city=item["city"],
                category=item["category"],
                demand_band=item["demand_band"],
                demand_level=item["demand_level"],
                active_communities_count=supply,
                opportunity_type=opp_type,
                suggested_community_name=suggested_name,
                action_recommendation=(
                    f"Consider starting an active '{item['category']}' community in "
                    f"{location_phrase} (demand band: {item['demand_band']}, "
                    f"active communities: {supply})."
                ),
            )
        )

    return OpportunityRadarResponse(
        min_cohort_threshold=k,
        suppressed_cohorts_count=suppressed_count,
        privacy_notice=_PRIVACY_NOTICE,
        opportunities=opportunities,
    )
