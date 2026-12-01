from datetime import datetime, timezone
import re

from sqlalchemy.orm import Session

from models.checkin import CheckIn
from models.community import Community
from models.impact import MatchEvent
from models.membership import CommunityMembership
from models.profile import Profile
from models.user import User
from routers.privacy import ensure_user_privacy_defaults
from schemas.matching import CommunityRecommendation, MatchingCommunitiesResponse

_STOP_WORDS = {
    "a",
    "an",
    "and",
    "at",
    "by",
    "for",
    "from",
    "in",
    "of",
    "on",
    "or",
    "the",
    "to",
    "with",
}

_WEEKDAY_SET = ("mon", "tue", "wed", "thu", "fri")
_WEEKEND_SET = ("sat", "sun")
_ALL_SLOTS = ("morning", "afternoon", "evening")


def _extract_phrases_and_tokens(raw: str | None) -> tuple[set[str], set[str]]:
    """Normalize comma/semicolon-separated text into cleaned phrases and word tokens."""
    if not raw:
        return set(), set()

    phrases: set[str] = set()
    tokens: set[str] = set()
    for part in re.split(r"[,;|\n]+", raw):
        cleaned = " ".join(part.strip().lower().split())
        if not cleaned:
            continue
        phrases.add(cleaned)
        for word in re.findall(r"[a-z0-9]+", cleaned):
            if len(word) >= 2 and word not in _STOP_WORDS:
                tokens.add(word)

    return phrases, tokens


def _expand_days(days: list[str] | None) -> set[str]:
    expanded: set[str] = set()
    for day in days or []:
        d = day.strip().lower()
        if d == "weekdays":
            expanded.update(_WEEKDAY_SET)
        elif d == "weekends":
            expanded.update(_WEEKEND_SET)
        else:
            expanded.add(d)
    return expanded


def _expand_slots(slots: list[str] | None) -> set[str]:
    expanded: set[str] = set()
    for slot in slots or []:
        s = slot.strip().lower()
        if s == "flexible":
            expanded.update(_ALL_SLOTS)
        else:
            expanded.add(s)
    return expanded


def _score_community(
    community: Community,
    user_phrases: set[str],
    user_tokens: set[str],
    user_city: str | None,
    user_days: set[str],
    user_slots: set[str],
) -> tuple[int, list[str]]:
    """Compute a transparent, deterministic 0-100 relevance score and explanation list."""
    reasons: list[str] = []
    interest_score = 0

    cat_phrases, cat_tokens = _extract_phrases_and_tokens(community.category)
    exact_cat = cat_phrases & user_phrases
    if exact_cat:
        interest_score += 50
        reasons.append(f"Matched interest with category '{community.category.strip()}'")
    else:
        cat_overlap = cat_tokens & user_tokens
        if cat_overlap:
            interest_score += 30
            reasons.append(
                f"Interest overlap ({', '.join(sorted(cat_overlap))}) with category '{community.category.strip()}'"
            )

    _, name_tokens = _extract_phrases_and_tokens(community.name)
    _, desc_tokens = _extract_phrases_and_tokens(community.description)
    detail_overlap = (name_tokens | desc_tokens) & user_tokens
    if detail_overlap:
        bonus = min(10, 5 * len(detail_overlap))
        interest_score += bonus
        reasons.append(
            f"Interest keyword match ({', '.join(sorted(detail_overlap))}) in community details"
        )

    # Require at least one interest signal so unrelated communities are never recommended
    if interest_score == 0:
        return 0, []

    city_score = 0
    if user_city and community.city:
        comm_city = " ".join(community.city.strip().lower().split())
        if comm_city and comm_city == user_city:
            city_score = 25
            reasons.append(f"Located in your preferred city ({community.city.strip()})")

    availability_score = 0
    if isinstance(community.availability, dict):
        comm_days = _expand_days(community.availability.get("days"))
        comm_slots = _expand_slots(community.availability.get("time_slots"))

        if user_days and comm_days:
            day_overlap = sorted(user_days & comm_days)
            if day_overlap:
                availability_score += 8
                reasons.append(f"Schedule aligns on {', '.join(day_overlap)}")

        if user_slots and comm_slots:
            slot_overlap = sorted(user_slots & comm_slots)
            if slot_overlap:
                availability_score += 7
                reasons.append(f"Time slot aligns ({', '.join(slot_overlap)})")

    total_score = min(100, interest_score + city_score + availability_score)
    return total_score, reasons


def recommend_communities_for_user(
    db: Session,
    current_user: User,
    limit: int = 20,
    offset: int = 0,
) -> MatchingCommunitiesResponse:
    """Generate explainable active-community recommendations if matching consent is granted."""
    prefs, consent_map = ensure_user_privacy_defaults(db, current_user.id)
    consent = consent_map.get("interest_matching")

    if not prefs.allow_interest_matching or consent is None or not consent.granted:
        return MatchingCommunitiesResponse(
            matching_enabled=False,
            message=(
                "Interest-based community matching is disabled. Grant the optional "
                "'interest_matching' consent in /privacy/consents or /privacy/preferences "
                "to receive recommendations."
            ),
            total=0,
            limit=limit,
            offset=offset,
            recommendations=[],
        )

    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()

    # Collect user interests strictly from consented profile + explicitly public check-ins
    user_phrases: set[str] = set()
    user_tokens: set[str] = set()

    if profile and profile.interests:
        p_phrases, p_tokens = _extract_phrases_and_tokens(profile.interests)
        user_phrases |= p_phrases
        user_tokens |= p_tokens

    public_checkins = (
        db.query(CheckIn)
        .filter(CheckIn.user_id == current_user.id, CheckIn.is_private == False)
        .all()
    )
    for checkin in public_checkins:
        c_phrases, c_tokens = _extract_phrases_and_tokens(checkin.interests)
        user_phrases |= c_phrases
        user_tokens |= c_tokens

    if not user_phrases and not user_tokens:
        return MatchingCommunitiesResponse(
            matching_enabled=True,
            message="No interests found yet. Add interests to your profile to receive recommendations.",
            total=0,
            limit=limit,
            offset=offset,
            recommendations=[],
        )

    user_city = (
        " ".join(profile.city.strip().lower().split())
        if profile and profile.city and profile.city.strip()
        else None
    )
    user_days = (
        _expand_days(profile.availability.get("days"))
        if profile and isinstance(profile.availability, dict)
        else set()
    )
    user_slots = (
        _expand_slots(profile.availability.get("time_slots"))
        if profile and isinstance(profile.availability, dict)
        else set()
    )

    joined_ids = {
        row[0]
        for row in db.query(CommunityMembership.community_id)
        .filter(
            CommunityMembership.user_id == current_user.id,
            CommunityMembership.status == "active",
        )
        .all()
    }

    active_communities = (
        db.query(Community)
        .filter(Community.is_active == True)
        .order_by(Community.id.asc())
        .all()
    )

    scored: list[CommunityRecommendation] = []
    for community in active_communities:
        if community.id in joined_ids:
            continue
        score, reasons = _score_community(
            community=community,
            user_phrases=user_phrases,
            user_tokens=user_tokens,
            user_city=user_city,
            user_days=user_days,
            user_slots=user_slots,
        )
        if score > 0:
            scored.append(
                CommunityRecommendation(
                    community_id=community.id,
                    name=community.name,
                    description=community.description,
                    category=community.category,
                    city=community.city,
                    availability=community.availability,
                    relevance_score=score,
                    match_reasons=reasons,
                )
            )

    scored.sort(key=lambda item: (-item.relevance_score, item.community_id))
    total = len(scored)
    paginated = scored[offset : offset + limit]

    if paginated:
        now = datetime.now(timezone.utc)
        rec_ids = [rec.community_id for rec in paginated]
        existing_events = {
            ev.community_id: ev
            for ev in db.query(MatchEvent)
            .filter(
                MatchEvent.user_id == current_user.id,
                MatchEvent.community_id.in_(rec_ids),
            )
            .all()
        }
        for rec in paginated:
            existing = existing_events.get(rec.community_id)
            if existing is None:
                db.add(
                    MatchEvent(
                        user_id=current_user.id,
                        community_id=rec.community_id,
                        relevance_score=rec.relevance_score,
                        times_recommended=1,
                        last_matched_at=now,
                    )
                )
            else:
                existing.relevance_score = rec.relevance_score
                existing.times_recommended += 1
                existing.last_matched_at = now
        db.commit()

    return MatchingCommunitiesResponse(
        matching_enabled=True,
        message=f"Found {total} matching active community recommendation(s).",
        total=total,
        limit=limit,
        offset=offset,
        recommendations=paginated,
    )
