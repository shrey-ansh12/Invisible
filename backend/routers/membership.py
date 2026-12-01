from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from core.rate_limit import rate_limit
from dependencies import get_current_user, get_db
from models.community import Community
from models.membership import CommunityMembership
from models.profile import Profile
from models.user import User
from schemas.membership import (
    CommunityMemberView,
    MembershipResponse,
    MembershipStatusFilter,
    MyMembershipResponse,
)

router = APIRouter(tags=["Community Membership"])


@router.post(
    "/communities/{community_id}/join",
    response_model=MembershipResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Join a community",
    dependencies=[Depends(rate_limit("write"))],
)
def join_community(
    community_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Join an active community. Prevents duplicate active memberships and reactivates prior left memberships."""
    community = db.query(Community).filter(Community.id == community_id).first()
    if community is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Community not found",
        )
    if not community.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot join an inactive community",
        )

    existing = (
        db.query(CommunityMembership)
        .filter(
            CommunityMembership.user_id == current_user.id,
            CommunityMembership.community_id == community_id,
        )
        .first()
    )

    if existing is not None:
        if existing.status == "active":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Already a member of this community",
            )
        existing.status = "active"
        existing.joined_at = datetime.now(timezone.utc)
        existing.left_at = None
        try:
            db.commit()
            db.refresh(existing)
        except IntegrityError:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Membership conflict",
            )
        return existing

    membership = CommunityMembership(
        user_id=current_user.id,
        community_id=community_id,
        status="active",
    )

    try:
        db.add(membership)
        db.commit()
        db.refresh(membership)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Already a member of this community",
        )

    return membership


@router.delete(
    "/communities/{community_id}/leave",
    response_model=MembershipResponse,
    summary="Leave a community",
    dependencies=[Depends(rate_limit("write"))],
)
def leave_community(
    community_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Leave a community while preserving membership history (status='left', left_at timestamp)."""
    community = db.query(Community).filter(Community.id == community_id).first()
    if community is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Community not found",
        )

    membership = (
        db.query(CommunityMembership)
        .filter(
            CommunityMembership.user_id == current_user.id,
            CommunityMembership.community_id == community_id,
            CommunityMembership.status == "active",
        )
        .first()
    )
    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active membership not found",
        )

    membership.status = "left"
    membership.left_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(membership)

    return membership


@router.get(
    "/memberships/my",
    response_model=list[MyMembershipResponse],
    summary="List my community memberships",
)
def get_my_memberships(
    membership_status: MembershipStatusFilter = Query(
        default="active",
        alias="status",
        description="Filter by membership status: active, left, or all",
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve the authenticated user's joined communities and optionally prior membership history."""
    query = (
        db.query(CommunityMembership)
        .options(joinedload(CommunityMembership.community))
        .filter(CommunityMembership.user_id == current_user.id)
    )

    if membership_status != "all":
        query = query.filter(CommunityMembership.status == membership_status)

    return query.order_by(CommunityMembership.joined_at.desc()).all()


@router.get(
    "/communities/{community_id}/members",
    response_model=list[CommunityMemberView],
    summary="List community members (creator or admin only)",
)
def get_community_members(
    community_id: int,
    membership_status: MembershipStatusFilter = Query(
        default="active",
        alias="status",
        description="Filter by membership status: active, left, or all",
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List community members without exposing private user data (creator or admin only)."""
    community = db.query(Community).filter(Community.id == community_id).first()
    if community is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Community not found",
        )

    if not current_user.is_admin and (
        community.created_by is None or community.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view members of this community",
        )

    query = (
        db.query(CommunityMembership, User, Profile)
        .join(User, User.id == CommunityMembership.user_id)
        .outerjoin(Profile, Profile.user_id == User.id)
        .filter(CommunityMembership.community_id == community_id)
    )

    if membership_status != "all":
        query = query.filter(CommunityMembership.status == membership_status)

    rows = query.order_by(CommunityMembership.joined_at.asc()).all()

    return [
        CommunityMemberView(
            membership_id=membership.id,
            user_id=user.id,
            username=user.username,
            display_name=profile.display_name if profile else None,
            status=membership.status,
            joined_at=membership.joined_at,
            left_at=membership.left_at,
        )
        for membership, user, profile in rows
    ]
