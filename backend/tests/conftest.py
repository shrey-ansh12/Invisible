import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from core.rate_limit import rate_limiter
from database import Base
from dependencies import get_db
from main import app

# Import all models so Base.metadata registers every table
from models.user import User  # noqa: F401
from models.profile import Profile  # noqa: F401
from models.checkin import CheckIn  # noqa: F401
from models.community import Community  # noqa: F401
from models.support_request import SupportRequest  # noqa: F401
from models.resource import Resource  # noqa: F401
from models.membership import CommunityMembership  # noqa: F401
from models.privacy import UserConsent, ConsentAuditLog, PrivacyPreference  # noqa: F401
from models.impact import MatchEvent, ParticipationRecord  # noqa: F401
from models.charity_event import (  # noqa: F401
    CharityEvent,
    CharityEventCommunity,
    CharityEventParticipant,
)

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    SQLALCHEMY_TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture()
def db_session():
    rate_limiter.reset()
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=test_engine)
        rate_limiter.reset()


@pytest.fixture()
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def register_and_login(
    client: TestClient,
    email: str,
    username: str,
    password: str = "StrongPass123!",
) -> dict:
    """Helper to register a user and return auth headers + user payload."""
    reg_res = client.post(
        "/auth/register",
        json={"email": email, "username": username, "password": password},
    )
    assert reg_res.status_code == 201, reg_res.text
    login_res = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == 200, login_res.text
    token = login_res.json()["access_token"]
    return {
        "user": reg_res.json(),
        "headers": {"Authorization": f"Bearer {token}"},
    }
