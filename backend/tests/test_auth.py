from sqlalchemy.exc import IntegrityError
from models.user import User


def test_register_and_login_flow(client):
    reg_res = client.post(
        "/auth/register",
        json={
            "email": "alice@example.com",
            "username": "alice",
            "password": "StrongPassword123",
        },
    )
    assert reg_res.status_code == 201
    user_data = reg_res.json()
    assert user_data["email"] == "alice@example.com"
    assert user_data["username"] == "alice"
    assert user_data["is_active"] is True
    assert user_data["is_admin"] is False
    assert "hashed_password" not in user_data

    login_res = client.post(
        "/auth/login",
        json={"email": "alice@example.com", "password": "StrongPassword123"},
    )
    assert login_res.status_code == 200
    token_data = login_res.json()
    assert token_data["token_type"] == "bearer"
    assert token_data["access_token"]

    me_res = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {token_data['access_token']}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["username"] == "alice"


def test_register_duplicate_email_and_username(client):
    payload = {
        "email": "dup@example.com",
        "username": "dupuser",
        "password": "StrongPassword123",
    }
    assert client.post("/auth/register", json=payload).status_code == 201

    res_email = client.post(
        "/auth/register",
        json={
            "email": "dup@example.com",
            "username": "otheruser",
            "password": "StrongPassword123",
        },
    )
    assert res_email.status_code == 409

    res_username = client.post(
        "/auth/register",
        json={
            "email": "other@example.com",
            "username": "dupuser",
            "password": "StrongPassword123",
        },
    )
    assert res_username.status_code == 409


def test_register_handles_integrity_error_with_rollback(client, db_session, monkeypatch):
    original_commit = db_session.commit
    rollback_called = {"value": False}
    original_rollback = db_session.rollback

    def fail_commit():
        raise IntegrityError("INSERT", {}, Exception("duplicate key"))

    def track_rollback():
        rollback_called["value"] = True
        return original_rollback()

    monkeypatch.setattr(db_session, "commit", fail_commit)
    monkeypatch.setattr(db_session, "rollback", track_rollback)

    res = client.post(
        "/auth/register",
        json={
            "email": "race@example.com",
            "username": "raceuser",
            "password": "StrongPassword123",
        },
    )
    assert res.status_code == 409
    assert rollback_called["value"] is True
    monkeypatch.setattr(db_session, "commit", original_commit)


def test_login_unknown_email_returns_401(client):
    res = client.post(
        "/auth/login",
        json={"email": "nobody@example.com", "password": "SomePassword123"},
    )
    assert res.status_code == 401
    assert res.json()["detail"] == "Invalid email or password"


def test_login_wrong_password_returns_401(client):
    client.post(
        "/auth/register",
        json={
            "email": "bob@example.com",
            "username": "bob",
            "password": "CorrectPassword123",
        },
    )
    res = client.post(
        "/auth/login",
        json={"email": "bob@example.com", "password": "WrongPassword123"},
    )
    assert res.status_code == 401
    assert res.json()["detail"] == "Invalid email or password"


def test_login_inactive_user_returns_403(client, db_session):
    client.post(
        "/auth/register",
        json={
            "email": "inactive@example.com",
            "username": "inactiveuser",
            "password": "CorrectPassword123",
        },
    )
    user = db_session.query(User).filter(User.email == "inactive@example.com").first()
    user.is_active = False
    db_session.commit()

    res = client.post(
        "/auth/login",
        json={"email": "inactive@example.com", "password": "CorrectPassword123"},
    )
    assert res.status_code == 403


def test_me_requires_valid_token(client):
    assert client.get("/auth/me").status_code in (401, 403)
    res = client.get("/auth/me", headers={"Authorization": "Bearer invalid.token.here"})
    assert res.status_code == 401
