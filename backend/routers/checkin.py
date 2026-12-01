from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from dependencies import get_db, get_current_user
from models.user import User
from models.checkin import CheckIn
from schemas.checkin import CheckInCreate, CheckInResponse

router = APIRouter(
    prefix="/checkin",
    tags=["Check-in"]
)

@router.post(
    "/",
    response_model=CheckInResponse,
    status_code=201
)
def create_checkin(
    checkin_data: CheckInCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_checkin = CheckIn(
        user_id=current_user.id,
        mood=checkin_data.mood,
        interests=checkin_data.interests,
        connection_need=checkin_data.connection_need,
        is_private=checkin_data.is_private
    )

    db.add(new_checkin)
    db.commit()
    db.refresh(new_checkin)

    return new_checkin

@router.get(
    "/my",
    response_model=list[CheckInResponse]
)
def get_my_checkins(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    checkins = db.query(CheckIn).filter(
        CheckIn.user_id == current_user.id
    ).order_by(
        CheckIn.created_at.desc()
    ).all()

    return checkins