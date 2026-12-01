from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from dependencies import get_current_user, get_db
from models.user import User
from schemas.matching import MatchingCommunitiesResponse
from services.matching import recommend_communities_for_user

router = APIRouter(
    prefix="/matching",
    tags=["Smart Matching"],
)


@router.get(
    "/communities",
    response_model=MatchingCommunitiesResponse,
    summary="Recommend active communities based on consented interests and preferences",
)
def get_community_recommendations(
    limit: int = Query(default=20, ge=1, le=100, description="Maximum recommendations per page"),
    offset: int = Query(default=0, ge=0, description="Pagination offset"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return explainable active community recommendations when interest-matching consent is enabled."""
    return recommend_communities_for_user(
        db=db,
        current_user=current_user,
        limit=limit,
        offset=offset,
    )
