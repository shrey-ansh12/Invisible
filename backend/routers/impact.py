from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from core.rate_limit import rate_limit
from dependencies import get_current_user, get_db
from models.impact import ParticipationRecord
from models.user import User
from schemas.impact import (
    ImpactSummaryResponse,
    ParticipationCreate,
    ParticipationResponse,
    SupportRequestFulfillRequest,
    SupportRequestFulfillmentDecisionRequest,
    SupportRequestFulfillmentResponse,
)
from services.impact import (
    confirm_participation,
    decide_support_request_fulfillment,
    fulfill_support_request,
    get_impact_summary,
    record_participation,
)

router = APIRouter(
    prefix="/impact",
    tags=["Connection Impact"],
)


@router.post(
    "/participation",
    response_model=ParticipationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Record community activity attendance (creator or admin only)",
    dependencies=[Depends(rate_limit("write"))],
)
def create_participation_record(
    payload: ParticipationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Record a member's attendance at a community activity; requires participant confirmation."""
    return record_participation(db=db, payload=payload, current_user=current_user)


@router.post(
    "/participation/{participation_id}/confirm",
    response_model=ParticipationResponse,
    summary="Confirm own community participation",
    dependencies=[Depends(rate_limit("write"))],
)
def confirm_my_participation(
    participation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Confirm attendance recorded for the authenticated participant."""
    return confirm_participation(
        db=db, participation_id=participation_id, current_user=current_user
    )


@router.get(
    "/participation/my",
    response_model=list[ParticipationResponse],
    summary="List my participation records",
)
def get_my_participation_records(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve the authenticated user's own participation and confirmation records."""
    return (
        db.query(ParticipationRecord)
        .filter(ParticipationRecord.user_id == current_user.id)
        .order_by(ParticipationRecord.activity_date.desc(), ParticipationRecord.id.desc())
        .all()
    )


@router.post(
    "/support-requests/{request_id}/fulfill",
    response_model=SupportRequestFulfillmentResponse,
    summary="Mark a support request as fulfilled with confirmation evidence",
    dependencies=[Depends(rate_limit("write"))],
)
def mark_support_request_fulfilled(
    request_id: int,
    payload: SupportRequestFulfillRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a support request fulfilled with evidence; owner confirmation verifies fulfillment."""
    return fulfill_support_request(
        db=db, request_id=request_id, payload=payload, current_user=current_user
    )


@router.post(
    "/support-requests/{request_id}/confirm-fulfillment",
    response_model=SupportRequestFulfillmentResponse,
    summary="Confirm or reject fulfillment of own support request",
    dependencies=[Depends(rate_limit("write"))],
)
def confirm_or_reject_support_request_fulfillment(
    request_id: int,
    payload: SupportRequestFulfillmentDecisionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Allow the support request owner to confirm or reject an admin-marked fulfillment."""
    return decide_support_request_fulfillment(
        db=db, request_id=request_id, payload=payload, current_user=current_user
    )


@router.get(
    "/summary",
    response_model=ImpactSummaryResponse,
    summary="Real Connection Impact metrics summary",
)
def read_impact_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return platform-level impact metrics separating signups, memberships, matches, confirmed participation, and fulfilled requests."""
    return get_impact_summary(db)
