from datetime import datetime, timezone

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
from services.semantic import (
    ExtractedText,
    SemanticProfile,
    build_semantic_profile,
    compute_semantic_alignment,
    extract_text_features,
    score_event_location,
    score_location,
)

_WEEKDAY_SET = ("mon", "tue", "wed", "thu", "fri")
_WEEKEND_SET = ("sat", "sun")
_ALL_SLOTS = ("morning", "afternoon", "evening")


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
    user_sem: SemanticProfile,
    user_city: str | None,
    user_days: set[str],
    user_slots: set[str],
) -> tuple[int, list[str]]:
    """Compute a transparent, hybrid semantic + deterministic 0-100 relevance score."""
    reasons: list[str] = []
    interest_score = 0

    cat_ext = extract_text_features(community.category)
    name_ext = extract_text_features(community.name)
    desc_ext = extract_text_features(community.description)

    user_phrases = user_sem.text.phrases
    user_tokens = user_sem.text.tokens
    user_stems = user_sem.text.stems

    exact_cat = cat_ext.phrases & user_phrases
    if exact_cat:
        interest_score += 50
        reasons.append(f"Matched interest with category '{community.category.strip()}'")
    else:
        cat_overlap = cat_ext.tokens & user_tokens
        cat_stem_overlap = cat_ext.stems & user_stems
        if cat_overlap:
            interest_score += 30
            reasons.append(
                f"Interest overlap ({', '.join(sorted(cat_overlap))}) with category '{community.category.strip()}'"
            )
        elif cat_stem_overlap:
            interest_score += 28
            reasons.append(
                f"Related word match ({', '.join(sorted(cat_stem_overlap))}) with category '{community.category.strip()}'"
            )

    detail_tokens = name_ext.tokens | desc_ext.tokens
    detail_stems = name_ext.stems | desc_ext.stems
    detail_overlap = detail_tokens & user_tokens
    detail_stem_overlap = detail_stems & user_stems
    if detail_overlap:
        bonus = min(10, 5 * len(detail_overlap))
        interest_score += bonus
        reasons.append(
            f"Interest keyword match ({', '.join(sorted(detail_overlap)[:3])}) in community details"
        )
    elif detail_stem_overlap and not exact_cat:
        bonus = min(10, 5 * len(detail_stem_overlap))
        interest_score += bonus
        reasons.append(
            f"Related keyword match ({', '.join(sorted(detail_stem_overlap)[:3])}) in community details"
        )

    # Generalized semantic concept + subword alignment
    if not exact_cat:
        comm_features = ExtractedText(
            phrases=cat_ext.phrases | name_ext.phrases | desc_ext.phrases,
            tokens=cat_ext.tokens | detail_tokens,
            stems=cat_ext.stems | detail_stems,
            bigrams=cat_ext.bigrams | name_ext.bigrams | desc_ext.bigrams,
        )
        comm_sem = build_semantic_profile(comm_features)
        semantic_sim, semantic_reasons = compute_semantic_alignment(user_sem, comm_sem)
        if semantic_sim >= 0.12:
            semantic_score = max(18, min(46, round(46 * semantic_sim)))
            if semantic_score > interest_score:
                interest_score = semantic_score
            if semantic_reasons:
                reasons.append(semantic_reasons[0])

    interest_score = min(60, interest_score)

    # Require at least one interest or semantic signal so unrelated communities are never recommended
    if interest_score == 0:
        return 0, []

    # Location is a separate dimension: prioritizes same/nearby city, never silently hides strong matches
    city_score, city_reason = score_location(user_city, community.city)
    if city_reason:
        reasons.append(city_reason)

    # Availability is an optional bonus; missing availability never eliminates a community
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
    user_sem: SemanticProfile,
    user_city: str | None,
    user_city_display: str | None,
    joined_ids: set[int],
    matched_community_ids: set[int],
) -> tuple[int, list[str]]:
    """Score an upcoming CharityEvent using hybrid semantic + deterministic signals."""
    reasons: list[str] = []
    topic_score = 0

    type_ext = extract_text_features(event.event_type)
    cause_ext = extract_text_features(event.cause)
    title_ext = extract_text_features(event.title)
    desc_ext = extract_text_features(event.description)

    user_phrases = user_sem.text.phrases
    user_tokens = user_sem.text.tokens

    exact_type = (type_ext.phrases | cause_ext.phrases) & user_phrases
    event_tokens = type_ext.tokens | cause_ext.tokens | title_ext.tokens | desc_ext.tokens
    literal_overlap = event_tokens & user_tokens

    if exact_type:
        topic_score += 40
        reasons.append(f"Matches your interest in '{event.event_type.strip()}'")
    elif literal_overlap:
        topic_score += min(35, 15 + 5 * len(literal_overlap))
        reasons.append(
            f"Matches interest keywords ({', '.join(sorted(literal_overlap)[:3])})"
        )
    else:
        ev_features = ExtractedText(
            phrases=type_ext.phrases | cause_ext.phrases | title_ext.phrases | desc_ext.phrases,
            tokens=event_tokens,
            stems=type_ext.stems | cause_ext.stems | title_ext.stems | desc_ext.stems,
            bigrams=type_ext.bigrams | cause_ext.bigrams | title_ext.bigrams | desc_ext.bigrams,
        )
        ev_sem = build_semantic_profile(ev_features)
        semantic_sim, semantic_reasons = compute_semantic_alignment(user_sem, ev_sem)
        if semantic_sim >= 0.12:
            topic_score += max(18, min(35, round(35 * semantic_sim)))
            if semantic_reasons:
                reasons.append(semantic_reasons[0])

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

    city_score, city_reason = score_event_location(
        user_city=user_city,
        user_city_display=user_city_display,
        event_location=event.location,
    )
    if city_reason:
        reasons.append(city_reason)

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
    user_stems: set[str] = set()
    user_bigrams: set[str] = set()

    def _merge_features(ext: ExtractedText) -> None:
        user_phrases.update(ext.phrases)
        user_tokens.update(ext.tokens)
        user_stems.update(ext.stems)
        user_bigrams.update(ext.bigrams)

    if profile and profile.interests:
        _merge_features(extract_text_features(profile.interests))

    public_checkins = (
        db.query(CheckIn)
        .filter(CheckIn.user_id == current_user.id, CheckIn.is_private == False)
        .all()
    )
    for checkin in public_checkins:
        _merge_features(extract_text_features(checkin.interests))
        if checkin.connection_need:
            _merge_features(extract_text_features(checkin.connection_need))

    user_memberships = (
        db.query(CommunityMembership)
        .options(joinedload(CommunityMembership.community))
        .filter(CommunityMembership.user_id == current_user.id)
        .all()
    )
    joined_ids: set[int] = set()
    for membership in user_memberships:
        if membership.status == "active":
            joined_ids.add(membership.community_id)
        if membership.community:
            if membership.community.category:
                _merge_features(extract_text_features(membership.community.category))
            if membership.community.name:
                _merge_features(extract_text_features(membership.community.name))

    user_features = ExtractedText(
        phrases=user_phrases,
        tokens=user_tokens,
        stems=user_stems,
        bigrams=user_bigrams,
    )
    user_sem = build_semantic_profile(user_features)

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
            user_sem=user_sem,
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
            user_sem=user_sem,
            user_city=user_city,
            user_city_display=user_city_display,
            joined_ids=joined_ids,
            matched_community_ids=matched_community_ids,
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
