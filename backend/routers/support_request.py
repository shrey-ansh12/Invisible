from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from core.rate_limit import rate_limit
from dependencies import get_db, get_current_user
from models.user import User
from models.support_request import SupportRequest
from schemas.support_request import (
    SupportRequestCreate,
    SupportRequestResponse
)

router = APIRouter(
    prefix="/support-requests",
    tags=["Support Requests"]
)

@router.post(
    "/",
    response_model=SupportRequestResponse,
    status_code=201,
    dependencies=[Depends(rate_limit("write"))],
)
def create_support_request(
    request_data: SupportRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_request = SupportRequest(
        user_id=current_user.id,
        category=request_data.category,
        description=request_data.description,
        city=request_data.city,
        is_anonymous=request_data.is_anonymous
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return new_request

@router.get(
    "/my",
    response_model=list[SupportRequestResponse]
)
def get_my_support_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    requests = db.query(SupportRequest).filter(
        SupportRequest.user_id == current_user.id
    ).order_by(
        SupportRequest.created_at.desc()
    ).all()

    return requests