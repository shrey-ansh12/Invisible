from datetime import datetime, timezone
import re

from sqlalchemy.orm import Session, joinedload

from models.charity_event import CharityEvent
from models.checkin import CheckIn
from models.community import Community
from models.impact import MatchEvent
from models.membership import CommunityMembership
from models.profile import Profile
from models.user import User
from routers.privacy import ensure_user_privacy_defaults
from schemas.matching import (
    CommunityRecommendation,
    EventRecommendation,
    MatchingCommunitiesResponse,
)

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

# Curated, deterministic intent/concept clusters to bridge everyday human phrasing
# (e.g. "just moved", "practicing speaking") to communities and events without any LLM.
_CONCEPT_CLUSTERS: tuple[tuple[str, str, set[str]], ...] = (
    (
        "newcomer_study",
        "newcomer welcome & study support",
        {
            "abroad",
            "adjusting",
            "anmeldung",
            "arrived",
            "buddy",
            "exam",
            "international",
            "library",
            "moved",
            "new",
            "newcomer",
            "onboarding",
            "orientation",
            "registration",
            "settled",
            "student",
            "students",
            "study",
            "studying",
            "university",
            "welcome",
        },
    ),
    (
        "language_conversation",
        "language practice & relaxed conversation",
        {
            "bilingual",
            "chai",
            "coffee",
            "converse",
            "conversation",
            "english",
            "exchange",
            "fluent",
            "german",
            "language",
            "practice",
            "speak",
            "speaking",
            "talk",
            "tandem",
            "tea",
        },
    ),
    (
        "active_outdoors",
        "outdoor movement & casual sports",
        {
            "active",
            "badminton",
            "club",
            "doubles",
            "exercise",
            "fitness",
            "garden",
            "hike",
            "hiking",
            "movement",
            "nature",
            "outdoor",
            "outdoors",
            "park",
            "parks",
            "sport",
            "sports",
            "stroll",
            "trail",
            "walk",
            "walkers",
            "walking",
        },
    ),
    (
        "digital_accessibility",
        "digital inclusion & accessible tech help",
        {
            "accessible",
            "accessibility",
            "banking",
            "computer",
            "digital",
            "elder",
            "elderly",
            "grandfather",
            "grandmother",
            "grandparent",
            "grandparents",
            "laptop",
            "literacy",
            "lowvision",
            "neurodivergent",
            "older",
            "phone",
            "portal",
            "reader",
            "senior",
            "seniors",
            "smartphone",
            "tech",
            "technology",
            "telehealth",
        },
    ),
    (
        "remote_coworking",
        "shared focus & remote work company",
        {
            "company",
            "cowork",
            "coworking",
            "desk",
            "designer",
            "engineer",
            "focus",
            "freelance",
            "freelancer",
            "home",
            "isolated",
            "quiet",
            "remote",
            "silent",
            "solo",
            "wfh",
            "work",
        },
    ),
    (
        "volunteering_mutual_aid",
        "hands-on volunteering & neighborhood care",
        {
            "aid",
            "care",
            "charity",
            "cleanup",
            "clothing",
            "companionship",
            "drive",
            "essentials",
            "food",
            "helping",
            "neighbor",
            "neighbors",
            "neighborhood",
            "ngo",
            "pantry",
            "volunteer",
            "volunteering",
            "warmth",
            "winter",
        },
    ),
)


def _match_concepts(tokens: set[str], phrases: set[str]) -> dict[str, tuple[str, list[str]]]:
    """Identify matching deterministic concepts and matched user cues."""
    all_tokens = set(tokens)
    for phrase in phrases:
        for word in re.findall(r"[a-z0-9]+", phrase):
            if len(word) >= 2 and word not in _STOP_WORDS:
                all_tokens.add(word)

    matched: dict[str, tuple[str, list[str]]] = {}
    for cid, label, cues in _CONCEPT_CLUSTERS:
        hits = sorted(all_tokens & cues)
        if hits:
            matched[cid] = (label, hits)
    return matched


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
    user_concepts: dict[str, tuple[str, list[str]]],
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

    # Deterministic intent/concept fallback when literal tokens miss everyday phrasing
    if interest_score == 0 and user_concepts:
        target_tokens = cat_tokens | name_tokens | desc_tokens
        target_concepts = _match_concepts(target_tokens, cat_phrases)
        shared_ids = [cid for cid in user_concepts if cid in target_concepts]
        if shared_ids:
            interest_score = 35 if len(shared_ids) >= 2 else 25
            for cid in shared_ids[:2]:
                label, user_cues = user_concepts[cid]
                reasons.append(
                    f"Intent alignment ({label}: {', '.join(user_cues[:3])})"
                )

    # Require at least one interest or concept signal so unrelated communities are never recommended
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


def _score_charity_event(
    event: CharityEvent,
    user_phrases: set[str],
    user_tokens: set[str],
    user_concepts: dict[str, tuple[str, list[str]]],
    user_city: str | None,
    user_city_display: str | None,
    joined_ids: set[int],
    matched_community_ids: set[int],
    user_id: int,
) -> tuple[int, list[str]]:
    """Score an upcoming CharityEvent deterministically using consented profile/community signals."""
    reasons: list[str] = []
    topic_score = 0

    type_phrases, type_tokens = _extract_phrases_and_tokens(event.event_type)
    cause_phrases, cause_tokens = _extract_phrases_and_tokens(event.cause)
    _, title_tokens = _extract_phrases_and_tokens(event.title)
    _, desc_tokens = _extract_phrases_and_tokens(event.description)

    exact_type = (type_phrases | cause_phrases) & user_phrases
    event_tokens = type_tokens | cause_tokens | title_tokens | desc_tokens
    literal_overlap = event_tokens & user_tokens

    if exact_type:
        topic_score += 40
        reasons.append(f"Matches your interest in '{event.event_type.strip()}'")
    elif literal_overlap:
        topic_score += min(35, 15 + 5 * len(literal_overlap))
        reasons.append(
            f"Matches interest keywords ({', '.join(sorted(literal_overlap)[:3])})"
        )
    elif user_concepts:
        event_concepts = _match_concepts(event_tokens, type_phrases | cause_phrases)
        shared_ids = [cid for cid in user_concepts if cid in event_concepts]
        if shared_ids:
            topic_score += 30 if len(shared_ids) >= 2 else 22
            first_label, cues = user_concepts[shared_ids[0]]
            reasons.append(
                f"Aligns with {first_label} ({', '.join(cues[:2])})"
            )

    collab_ids = {link.community_id for link in (event.community_links or [])}
    collab_score = 0
    if collab_ids & joined_ids:
        collab_score = 30
        reasons.append("Collaborates with a community you joined")
    elif collab_ids & matched_community_ids:
        collab_score = 20
        reasons.append("Collaborates with one of your recommended communities")

    if topic_score == 0 and collab_score == 0:
        return 0, []

    city_score = 0
    if user_city and event.location and user_city in event.location.lower():
        city_score = 25
        reasons.append(
            f"Happening in {user_city_display or user_city.title()}"
        )

    total = min(100, topic_score + collab_score + city_score)
    return total, reasons


def recommend_communities_for_user(
    db: Session,
    current_user: User,
    limit: int = 20,
    offset: int = 0,
) -> MatchingCommunitiesResponse:
    """Generate explainable active-community and upcoming-event recommendations when consent is granted."""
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
            recommended_events=[],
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
        if checkin.connection_need:
            n_phrases, n_tokens = _extract_phrases_and_tokens(checkin.connection_need)
            user_phrases |= n_phrases
            user_tokens |= n_tokens

    user_concepts = _match_concepts(user_tokens, user_phrases)

    joined_ids = {
        row[0]
        for row in db.query(CommunityMembership.community_id)
        .filter(
            CommunityMembership.user_id == current_user.id,
            CommunityMembership.status == "active",
        )
        .all()
    }

    if not user_phrases and not user_tokens and not joined_ids:
        return MatchingCommunitiesResponse(
            matching_enabled=True,
            message="No interests found yet. Add interests to your profile to receive recommendations.",
            total=0,
            limit=limit,
            offset=offset,
            recommendations=[],
            recommended_events=[],
        )

    user_city_display = (
        " ".join(profile.city.strip().split())
        if profile and profile.city and profile.city.strip()
        else None
    )
    user_city = user_city_display.lower() if user_city_display else None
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
            user_concepts=user_concepts,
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

    # Recommend relevant upcoming Charity & Volunteering Events under the same matching consent
    matched_community_ids = {rec.community_id for rec in scored}
    upcoming_events = (
        db.query(CharityEvent)
        .options(
            joinedload(CharityEvent.community_links),
            joinedload(CharityEvent.participants),
        )
        .filter(CharityEvent.status == "upcoming")
        .order_by(CharityEvent.event_date.asc(), CharityEvent.id.asc())
        .all()
    )

    event_recs: list[EventRecommendation] = []
    for ev in upcoming_events:
        ev_score, ev_reasons = _score_charity_event(
            event=ev,
            user_phrases=user_phrases,
            user_tokens=user_tokens,
            user_concepts=user_concepts,
            user_city=user_city,
            user_city_display=user_city_display,
            joined_ids=joined_ids,
            matched_community_ids=matched_community_ids,
            user_id=current_user.id,
        )
        if ev_score > 0:
            active_participants = [
                p for p in (ev.participants or []) if p.status == "joined"
            ]
            event_recs.append(
                EventRecommendation(
                    event_id=ev.id,
                    title=ev.title,
                    description=ev.description,
                    event_date=ev.event_date,
                    event_time=ev.event_time,
                    location=ev.location,
                    event_type=ev.event_type,
                    cause=ev.cause,
                    organization_mode=ev.organization_mode,
                    partner_ngo_name=ev.partner_ngo_name,
                    participant_count=len(active_participants),
                    is_joined=any(
                        p.user_id == current_user.id for p in active_participants
                    ),
                    relevance_score=ev_score,
                    match_reasons=ev_reasons,
                )
            )

    event_recs.sort(key=lambda item: (-item.relevance_score, item.event_date, item.event_id))

    msg = (
        "No interests found yet. Add interests to your profile to receive recommendations."
        if not user_phrases and not user_tokens and total == 0
        else f"Found {total} matching active community recommendation(s)."
    )

    return MatchingCommunitiesResponse(
        matching_enabled=True,
        message=msg,
        total=total,
        limit=limit,
        offset=offset,
        recommendations=paginated,
        recommended_events=event_recs[:limit],
    )
