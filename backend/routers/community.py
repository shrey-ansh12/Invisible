from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from core.rate_limit import rate_limit
from dependencies import get_db, get_current_user
from models.user import User
from models.community import Community
from schemas.community import CommunityCreate, CommunityUpdate, CommunityResponse

router = APIRouter(
    prefix="/communities",
    tags=["Communities"]
)


def _get_active_community_or_404(community_id: int, db: Session) -> Community:
    community = db.query(Community).filter(
        Community.id == community_id,
        Community.is_active == True
    ).first()

    if community is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Community not found"
        )

    return community


def _ensure_can_manage_community(community: Community, current_user: User) -> None:
    if current_user.is_admin:
        return
    if community.created_by is None or community.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to manage this community"
        )


@router.post(
    "/",
    response_model=CommunityResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("write"))],
)
def create_community(
    community_data: CommunityCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_community = Community(
        name=community_data.name,
        description=community_data.description,
        category=community_data.category,
        city=community_data.city,
        availability=(
            community_data.availability.model_dump()
            if community_data.availability is not None
            else None
        ),
        created_by=current_user.id
    )

    db.add(new_community)
    db.commit()
    db.refresh(new_community)

    return new_community


@router.get(
    "/",
    response_model=list[CommunityResponse]
)
def get_communities(
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    communities = (
        db.query(Community)
        .filter(Community.is_active == True)
        .order_by(Community.id.asc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    return communities


@router.get(
    "/{community_id}",
    response_model=CommunityResponse
)
def get_community_by_id(
    community_id: int,
    db: Session = Depends(get_db)
):
    return _get_active_community_or_404(community_id, db)


@router.put(
    "/{community_id}",
    response_model=CommunityResponse,
    dependencies=[Depends(rate_limit("write"))],
)
def update_community(
    community_id: int,
    community_data: CommunityUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    community = _get_active_community_or_404(community_id, db)
    _ensure_can_manage_community(community, current_user)

    update_data = community_data.model_dump(
        exclude_unset=True
    )

    for field, value in update_data.items():
        if field == "name" and value is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Community name cannot be null",
            )
        setattr(community, field, value)

    db.commit()
    db.refresh(community)

    return community


@router.delete(
    "/{community_id}",
    dependencies=[Depends(rate_limit("write"))],
)
def delete_community(
    community_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    community = _get_active_community_or_404(community_id, db)
    _ensure_can_manage_community(community, current_user)

    community.is_active = False

    db.commit()

    return {
        "message": "Community deactivated successfully"
    }