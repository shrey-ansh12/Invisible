from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from dependencies import get_current_user, get_db
from models.user import User
from schemas.intelligence import ConnectionGapsResponse, OpportunityRadarResponse
from services.intelligence import get_connection_gaps, get_opportunity_radar

router = APIRouter(
    prefix="/intelligence",
    tags=["Community Intelligence"],
)


@router.get(
    "/connection-gaps",
    response_model=ConnectionGapsResponse,
    summary="Aggregated connection gap intelligence (k-anonymous)",
)
def read_connection_gaps(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Identify unmet connection demand aggregated by city and category with small-group suppression."""
    return get_connection_gaps(db)


@router.get(
    "/opportunity-radar",
    response_model=OpportunityRadarResponse,
    summary="Community creation opportunity radar",
)
def read_opportunity_radar(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Compare consented aggregated demand against active communities to suggest new community opportunities."""
    return get_opportunity_radar(db)
