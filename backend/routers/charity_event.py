from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Body, Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from jwt.exceptions import InvalidTokenError
from sqlalchemy.orm import Session, joinedload

from core.config import ALGORITHM, SECRET_KEY
from core.rate_limit import rate_limit
from dependencies import get_current_user, get_db
from models.charity_event import (
    CharityEvent,
    CharityEventCommunity,
    CharityEventParticipant,
)
from models.community import Community
from models.profile import Profile
from models.user import User
from schemas.charity_event import (
    CharityEventCreate,
    CharityEventJoinRequest,
    CharityEventParticipantView,
    CharityEventResponse,
    CharityEventStatus,
    CharityEventUpdate,
    CollaboratingCommunityView,
)

router = APIRouter(
    prefix="/charity-events",
    tags=["Charity Events"],
)

_optional_bearer = HTTPBearer(auto_error=False)


def _get_optional_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_optional_bearer),
    db: Session = Depends(get_db),
) -> User | None:
    if credentials is None:
        return None
    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
        user_id = int(payload["sub"])
    except (InvalidTokenError, KeyError, ValueError, TypeError):
        return None

    user = db.query(User).filter(User.id == user_id).first()
    if user is None or not user.is_active or user.deleted_at is not None:
        return None
    return user


def _get_event_or_404(event_id: int, db: Session) -> CharityEvent:
    event = (
        db.query(CharityEvent)
        .options(
            joinedload(CharityEvent.organizer),
            joinedload(CharityEvent.community_links).joinedload(
                CharityEventCommunity.community
            ),
            joinedload(CharityEvent.participants).joinedload(
                CharityEventParticipant.user
            ),
        )
        .filter(CharityEvent.id == event_id)
        .first()
    )
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Charity event not found",
        )
    return event


def _ensure_can_manage_event(event: CharityEvent, current_user: User) -> None:
    if current_user.is_admin:
        return
    if event.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to manage this charity event",
        )


def _validate_active_communities(
    community_ids: list[int], db: Session
) -> list[Community]:
    if not community_ids:
        return []
    communities = (
        db.query(Community)
        .filter(Community.id.in_(community_ids), Community.is_active == True)
        .all()
    )
    by_id = {community.id: community for community in communities}
    missing = [cid for cid in community_ids if cid not in by_id]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid or inactive collaborating community ID(s): {', '.join(map(str, missing))}",
        )
    return [by_id[cid] for cid in community_ids]


def _serialize_event(
    event: CharityEvent, current_user: User | None = None
) -> CharityEventResponse:
    organizer = event.organizer
    if organizer is not None and organizer.is_active and organizer.deleted_at is None:
        organizer_username = organizer.username
    else:
        organizer_username = "Community Organizer"

    collaborating = [
        CollaboratingCommunityView.model_validate(link.community)
        for link in event.community_links
        if link.community is not None and link.community.is_active
    ]

    active_participants = [
        p
        for p in event.participants
        if p.status == "joined"
        and p.user is not None
        and p.user.is_active
        and p.user.deleted_at is None
    ]
    is_joined = (
        any(p.user_id == current_user.id for p in active_participants)
        if current_user is not None
        else False
    )

    return CharityEventResponse(
        id=event.id,
        title=event.title,
        description=event.description,
        event_date=event.event_date,
        event_time=event.event_time,
        location=event.location,
        event_type=event.event_type,
        cause=event.cause,
        organization_mode=event.organization_mode,
        partner_ngo_name=event.partner_ngo_name,
        status=event.status,
        created_by=event.created_by,
        organizer_username=organizer_username,
        participant_count=len(active_participants),
        is_joined=is_joined,
        collaborating_communities=collaborating,
        created_at=event.created_at,
        updated_at=event.updated_at,
    )


@router.post(
    "/",
    response_model=CharityEventResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("write"))],
)
def create_charity_event(
    payload: CharityEventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a charity or volunteering event with optional community and NGO collaborations."""
    communities = _validate_active_communities(payload.community_ids, db)

    new_event = CharityEvent(
        title=payload.title,
        description=payload.description,
        event_date=payload.event_date,
        event_time=payload.event_time,
        location=payload.location,
        event_type=payload.event_type,
        cause=payload.cause,
        organization_mode=payload.organization_mode,
        partner_ngo_name=payload.partner_ngo_name,
        status="upcoming",
        created_by=current_user.id,
    )
    db.add(new_event)
    db.flush()

    for community in communities:
        db.add(
            CharityEventCommunity(
                event_id=new_event.id,
                community_id=community.id,
            )
        )

    db.commit()
    loaded = _get_event_or_404(new_event.id, db)
    return _serialize_event(loaded, current_user)


@router.get(
    "/",
    response_model=list[CharityEventResponse],
)
def list_charity_events(
    status_filter: CharityEventStatus | Literal["all"] = Query(
        default="all", alias="status"
    ),
    event_type: str | None = Query(default=None),
    location: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User | None = Depends(_get_optional_current_user),
):
    """Browse charity and volunteering events with optional status, type, and location filters."""
    query = db.query(CharityEvent).options(
        joinedload(CharityEvent.organizer),
        joinedload(CharityEvent.community_links).joinedload(
            CharityEventCommunity.community
        ),
        joinedload(CharityEvent.participants).joinedload(CharityEventParticipant.user),
    )

    if status_filter != "all":
        query = query.filter(CharityEvent.status == status_filter)
    if event_type and event_type.strip():
        query = query.filter(CharityEvent.event_type.ilike(f"%{event_type.strip()}%"))
    if location and location.strip():
        query = query.filter(CharityEvent.location.ilike(f"%{location.strip()}%"))

    events = (
        query.order_by(CharityEvent.event_date.asc(), CharityEvent.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [_serialize_event(event, current_user) for event in events]


@router.get(
    "/{event_id}",
    response_model=CharityEventResponse,
)
def get_charity_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(_get_optional_current_user),
):
    """Retrieve details for a single charity or volunteering event."""
    event = _get_event_or_404(event_id, db)
    return _serialize_event(event, current_user)


@router.put(
    "/{event_id}",
    response_model=CharityEventResponse,
    dependencies=[Depends(rate_limit("write"))],
)
def update_charity_event(
    event_id: int,
    payload: CharityEventUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a charity event's details, collaborations, or status (organizer or admin only)."""
    event = _get_event_or_404(event_id, db)
    _ensure_can_manage_event(event, current_user)

    update_data = payload.model_dump(exclude_unset=True)
    non_nullable_fields = {
        "title",
        "event_date",
        "event_time",
        "location",
        "event_type",
        "cause",
        "organization_mode",
        "status",
    }
    for field in non_nullable_fields:
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Field '{field}' cannot be null",
            )

    new_mode = update_data.get("organization_mode", event.organization_mode)
    new_partner = (
        update_data["partner_ngo_name"]
        if "partner_ngo_name" in update_data
        else event.partner_ngo_name
    )
    if "community_ids" in update_data:
        if update_data["community_ids"] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Field 'community_ids' cannot be null",
            )
        next_community_ids = update_data["community_ids"]
    else:
        next_community_ids = [link.community_id for link in event.community_links]

    if new_mode == "collaborative" and not new_partner and not next_community_ids:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Collaborative events require at least one collaborating community or partner NGO",
        )

    for field in (
        "title",
        "description",
        "event_date",
        "event_time",
        "location",
        "event_type",
        "cause",
        "organization_mode",
        "partner_ngo_name",
        "status",
    ):
        if field in update_data:
            setattr(event, field, update_data[field])

    if new_mode == "independent":
        event.partner_ngo_name = None
        event.community_links.clear()
    elif "community_ids" in update_data:
        communities = _validate_active_communities(next_community_ids, db)
        event.community_links.clear()
        db.flush()
        for community in communities:
            db.add(
                CharityEventCommunity(
                    event_id=event.id,
                    community_id=community.id,
                )
            )

    db.commit()
    db.expire_all()
    loaded = _get_event_or_404(event.id, db)
    return _serialize_event(loaded, current_user)


@router.post(
    "/{event_id}/cancel",
    response_model=CharityEventResponse,
    dependencies=[Depends(rate_limit("write"))],
)
def cancel_charity_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cancel an upcoming charity event (organizer or admin only)."""
    event = _get_event_or_404(event_id, db)
    _ensure_can_manage_event(event, current_user)

    if event.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Completed events cannot be cancelled",
        )
    if event.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event is already cancelled",
        )

    event.status = "cancelled"
    db.commit()
    loaded = _get_event_or_404(event.id, db)
    return _serialize_event(loaded, current_user)


@router.post(
    "/{event_id}/join",
    response_model=CharityEventResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(rate_limit("write"))],
)
def join_charity_event(
    event_id: int,
    payload: CharityEventJoinRequest | None = Body(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Join or volunteer for an upcoming charity event."""
    event = _get_event_or_404(event_id, db)

    if event.status != "upcoming":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot join an event with status '{event.status}'",
        )

    role = payload.role if payload is not None else None
    existing = (
        db.query(CharityEventParticipant)
        .filter(
            CharityEventParticipant.event_id == event.id,
            CharityEventParticipant.user_id == current_user.id,
        )
        .first()
    )

    if existing is not None:
        if existing.status == "joined":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Already joined this charity event",
            )
        existing.status = "joined"
        existing.role = role
        existing.joined_at = datetime.now(timezone.utc)
        existing.left_at = None
    else:
        db.add(
            CharityEventParticipant(
                event_id=event.id,
                user_id=current_user.id,
                status="joined",
                role=role,
            )
        )

    db.commit()
    db.expire_all()
    loaded = _get_event_or_404(event.id, db)
    return _serialize_event(loaded, current_user)


@router.delete(
    "/{event_id}/leave",
    response_model=CharityEventResponse,
    dependencies=[Depends(rate_limit("write"))],
)
def leave_charity_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Leave a charity event you previously joined."""
    event = _get_event_or_404(event_id, db)
    existing = (
        db.query(CharityEventParticipant)
        .filter(
            CharityEventParticipant.event_id == event.id,
            CharityEventParticipant.user_id == current_user.id,
            CharityEventParticipant.status == "joined",
        )
        .first()
    )
    if existing is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active participation not found for this charity event",
        )

    existing.status = "left"
    existing.left_at = datetime.now(timezone.utc)
    db.commit()
    db.expire_all()
    loaded = _get_event_or_404(event.id, db)
    return _serialize_event(loaded, current_user)


@router.get(
    "/{event_id}/participants",
    response_model=list[CharityEventParticipantView],
)
def list_charity_event_participants(
    event_id: int,
    status_filter: Literal["joined", "left", "all"] = Query(
        default="joined", alias="status"
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List event participants without exposing sensitive personal data (organizer or admin only)."""
    event = _get_event_or_404(event_id, db)
    _ensure_can_manage_event(event, current_user)

    query = (
        db.query(CharityEventParticipant, User, Profile)
        .join(User, User.id == CharityEventParticipant.user_id)
        .outerjoin(Profile, Profile.user_id == User.id)
        .filter(
            CharityEventParticipant.event_id == event.id,
            User.is_active == True,
            User.deleted_at.is_(None),
        )
    )
    if status_filter != "all":
        query = query.filter(CharityEventParticipant.status == status_filter)

    rows = query.order_by(CharityEventParticipant.joined_at.asc()).all()
    return [
        CharityEventParticipantView(
            participant_id=participant.id,
            user_id=user.id,
            username=user.username,
            display_name=profile.display_name if profile is not None else None,
            role=participant.role,
            status=participant.status,
            joined_at=participant.joined_at,
            left_at=participant.left_at,
        )
        for participant, user, profile in rows
    ]
