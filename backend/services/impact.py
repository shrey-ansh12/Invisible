from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models.community import Community
from models.impact import MatchEvent, ParticipationRecord
from models.membership import CommunityMembership
from models.support_request import SupportRequest
from models.user import User
from schemas.impact import (
    FulfillmentMetrics,
    ImpactSummaryResponse,
    MatchMetrics,
    MembershipMetrics,
    ParticipationCreate,
    ParticipationMetrics,
    SignupMetrics,
    SupportRequestFulfillRequest,
    SupportRequestFulfillmentDecisionRequest,
)


def record_participation(
    db: Session,
    payload: ParticipationCreate,
    current_user: User,
) -> ParticipationRecord:
    """Record community activity attendance (organizer or admin only); requires active membership."""
    community = db.query(Community).filter(Community.id == payload.community_id).first()
    if community is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Community not found",
        )
    if not community.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot record participation for an inactive community",
        )

    if not current_user.is_admin and (
        community.created_by is None or community.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the community creator or an administrator can record participation",
        )

    target_user = (
        db.query(User)
        .filter(User.id == payload.user_id, User.is_active == True, User.deleted_at.is_(None))
        .first()
    )
    if target_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Participant user not found or inactive",
        )

    membership = (
        db.query(CommunityMembership)
        .filter(
            CommunityMembership.user_id == payload.user_id,
            CommunityMembership.community_id == payload.community_id,
            CommunityMembership.status == "active",
        )
        .first()
    )
    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User must be an active member of the community to record participation",
        )

    existing = (
        db.query(ParticipationRecord)
        .filter(
            ParticipationRecord.user_id == payload.user_id,
            ParticipationRecord.community_id == payload.community_id,
            ParticipationRecord.activity_title == payload.activity_title,
            ParticipationRecord.activity_date == payload.activity_date,
        )
        .first()
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate participation record for this user, community, activity, and date",
        )

    record = ParticipationRecord(
        user_id=payload.user_id,
        community_id=payload.community_id,
        recorded_by=current_user.id,
        activity_title=payload.activity_title,
        activity_date=payload.activity_date,
        notes=payload.notes,
        user_confirmed=False,
    )

    try:
        db.add(record)
        db.commit()
        db.refresh(record)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate participation record for this user, community, activity, and date",
        )

    return record


def confirm_participation(
    db: Session,
    participation_id: int,
    current_user: User,
) -> ParticipationRecord:
    """Allow only the participant themselves to confirm an attendance record."""
    record = (
        db.query(ParticipationRecord)
        .filter(ParticipationRecord.id == participation_id)
        .first()
    )
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Participation record not found",
        )

    if record.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the participant can confirm their participation",
        )

    if record.user_confirmed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Participation is already confirmed",
        )

    record.user_confirmed = True
    record.confirmed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(record)
    return record


def fulfill_support_request(
    db: Session,
    request_id: int,
    payload: SupportRequestFulfillRequest,
    current_user: User,
) -> SupportRequest:
    """Mark a support request as fulfilled with evidence; owner confirmation required for verified fulfillment."""
    support_req = (
        db.query(SupportRequest).filter(SupportRequest.id == request_id).first()
    )
    if support_req is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Support request not found",
        )

    is_owner = support_req.user_id == current_user.id
    if not is_owner and not current_user.is_admin:
        # Return 404 to prevent probing or revealing anonymous request ownership
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Support request not found",
        )

    if support_req.status == "fulfilled":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Support request fulfillment is already confirmed"
                if support_req.user_confirmed_fulfillment
                else "Support request is already marked as fulfilled and awaiting owner confirmation or rejection"
            ),
        )

    if payload.fulfilled_community_id is not None:
        community = (
            db.query(Community)
            .filter(Community.id == payload.fulfilled_community_id)
            .first()
        )
        if community is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Fulfilling community not found",
            )
        if not community.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot reference an inactive community",
            )

    support_req.status = "fulfilled"
    support_req.fulfilled_at = datetime.now(timezone.utc)
    support_req.fulfilled_community_id = payload.fulfilled_community_id
    support_req.fulfillment_note = payload.fulfillment_note
    if is_owner:
        support_req.user_confirmed_fulfillment = True

    db.commit()
    db.refresh(support_req)
    return support_req


def decide_support_request_fulfillment(
    db: Session,
    request_id: int,
    payload: SupportRequestFulfillmentDecisionRequest,
    current_user: User,
) -> SupportRequest:
    """Allow only the support request owner to confirm or reject a pending fulfillment."""
    support_req = (
        db.query(SupportRequest).filter(SupportRequest.id == request_id).first()
    )
    if support_req is None or support_req.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Support request not found",
        )

    if support_req.status != "fulfilled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Support request has not been marked as fulfilled yet",
        )

    if support_req.user_confirmed_fulfillment:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Support request fulfillment is already confirmed",
        )

    if payload.confirmed:
        support_req.user_confirmed_fulfillment = True
        if payload.note is not None:
            support_req.fulfillment_note = payload.note
    else:
        support_req.status = "open"
        support_req.user_confirmed_fulfillment = False
        support_req.fulfilled_at = None
        support_req.fulfilled_community_id = None
        support_req.fulfillment_note = payload.note

    db.commit()
    db.refresh(support_req)
    return support_req


def get_impact_summary(db: Session) -> ImpactSummaryResponse:
    """Compute aggregated funnel metrics strictly separating signups, memberships, matches, participation, and fulfillment."""
    active_users = (
        db.query(func.count(User.id))
        .filter(User.is_active == True, User.deleted_at.is_(None))
        .scalar()
        or 0
    )
    total_accounts = db.query(func.count(User.id)).scalar() or 0

    active_memberships = (
        db.query(func.count(CommunityMembership.id))
        .filter(CommunityMembership.status == "active")
        .scalar()
        or 0
    )
    total_memberships = db.query(func.count(CommunityMembership.id)).scalar() or 0

    unique_matches = db.query(func.count(MatchEvent.id)).scalar() or 0
    unique_users_matched = (
        db.query(func.count(func.distinct(MatchEvent.user_id))).scalar() or 0
    )
    total_deliveries = (
        db.query(func.coalesce(func.sum(MatchEvent.times_recommended), 0)).scalar() or 0
    )

    confirmed_participations = (
        db.query(func.count(ParticipationRecord.id))
        .filter(ParticipationRecord.user_confirmed == True)
        .scalar()
        or 0
    )
    pending_participations = (
        db.query(func.count(ParticipationRecord.id))
        .filter(ParticipationRecord.user_confirmed == False)
        .scalar()
        or 0
    )
    unique_confirmed_participants = (
        db.query(func.count(func.distinct(ParticipationRecord.user_id)))
        .filter(ParticipationRecord.user_confirmed == True)
        .scalar()
        or 0
    )

    confirmed_fulfilled = (
        db.query(func.count(SupportRequest.id))
        .filter(
            SupportRequest.status == "fulfilled",
            SupportRequest.user_confirmed_fulfillment == True,
        )
        .scalar()
        or 0
    )
    pending_fulfilled = (
        db.query(func.count(SupportRequest.id))
        .filter(
            SupportRequest.status == "fulfilled",
            SupportRequest.user_confirmed_fulfillment == False,
        )
        .scalar()
        or 0
    )
    open_requests = (
        db.query(func.count(SupportRequest.id))
        .filter(SupportRequest.status == "open")
        .scalar()
        or 0
    )

    return ImpactSummaryResponse(
        signups=SignupMetrics(
            active_registered_users=active_users,
            total_registered_accounts=total_accounts,
        ),
        memberships=MembershipMetrics(
            active_memberships=active_memberships,
            total_membership_records=total_memberships,
        ),
        matches=MatchMetrics(
            recommendations_generated=unique_matches,
            unique_user_community_matches=unique_matches,
            unique_users_matched=unique_users_matched,
            total_recommendation_deliveries=int(total_deliveries),
        ),
        participation=ParticipationMetrics(
            confirmed_participations=confirmed_participations,
            pending_confirmation_records=pending_participations,
            unique_confirmed_participants=unique_confirmed_participants,
        ),
        fulfilled_requests=FulfillmentMetrics(
            confirmed_fulfilled_requests=confirmed_fulfilled,
            pending_confirmation_fulfilled_requests=pending_fulfilled,
            open_support_requests=open_requests,
        ),
        methodology_note=(
            "Signups, community memberships, and match recommendations are tracked separately "
            "and are never counted as confirmed participation or fulfilled connection requests."
        ),
    )
