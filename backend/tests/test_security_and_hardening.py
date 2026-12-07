from datetime import datetime, timedelta, timezone
import jwt
from fastapi.testclient import TestClient

import core.config as app_config
from core.rate_limit import rate_limiter
from main import app
from models.user import User
from tests.conftest import register_and_login


def test_rate_limiting_auth_and_write_endpoints(client, monkeypatch):
    monkeypatch.setattr(app_config, "RATE_LIMIT_ENABLED", True)
    monkeypatch.setattr(app_config, "RATE_LIMIT_AUTH_MAX_REQUESTS", 3)
    monkeypatch.setattr(app_config, "RATE_LIMIT_WRITE_MAX_REQUESTS", 2)
    rate_limiter.reset()

    # Auth rate limit triggers 429 on 4th login attempt
    for _ in range(3):
        res = client.post(
            "/auth/login",
            json={"email": "ratelimit@example.com", "password": "SomePassword123"},
        )
        assert res.status_code == 401

    blocked = client.post(
        "/auth/login",
        json={"email": "ratelimit@example.com", "password": "SomePassword123"},
    )
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers

    # Write rate limit triggers 429 on 3rd check-in
    rate_limiter.reset()
    user = register_and_login(client, "wlimit@example.com", "wlimituser")
    for _ in range(2):
        assert (
            client.post(
                "/checkin/",
                headers=user["headers"],
                json={"mood": "calm"},
            ).status_code
            == 201
        )
    write_blocked = client.post(
        "/checkin/",
        headers=user["headers"],
        json={"mood": "calm"},
    )
    assert write_blocked.status_code == 429


def test_cors_and_security_headers(client):
    # Allowed local origin receives Access-Control-Allow-Origin
    allowed = client.options(
        "/health",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert allowed.headers.get("access-control-allow-credentials") == "true"

    # Production Vercel frontend origin passes preflight on /auth/register
    prod_preflight = client.options(
        "/auth/register",
        headers={
            "Origin": "https://invisible-blush.vercel.app",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type, authorization",
        },
    )
    assert prod_preflight.status_code == 200
    assert (
        prod_preflight.headers.get("access-control-allow-origin")
        == "https://invisible-blush.vercel.app"
    )
    assert prod_preflight.headers.get("access-control-allow-credentials") == "true"
    assert "POST" in (prod_preflight.headers.get("access-control-allow-methods") or "")

    # Actual request from production origin also receives Access-Control-Allow-Origin
    prod_get = client.get(
        "/health",
        headers={"Origin": "https://invisible-blush.vercel.app"},
    )
    assert prod_get.status_code == 200
    assert (
        prod_get.headers.get("access-control-allow-origin")
        == "https://invisible-blush.vercel.app"
    )

    # Disallowed origin does not receive Access-Control-Allow-Origin
    disallowed = client.options(
        "/health",
        headers={
            "Origin": "https://evil.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert disallowed.headers.get("access-control-allow-origin") is None

    # Security headers and no-store cache header on /auth/*
    me_unauth = client.get("/auth/me")
    assert me_unauth.headers.get("x-content-type-options") == "nosniff"
    assert me_unauth.headers.get("x-frame-options") == "DENY"
    assert me_unauth.headers.get("cache-control") == "no-store"


def test_parse_cors_origins_and_wildcard_credentials_safety():
    # Empty or None falls back to safe defaults including production frontend origin
    defaults = app_config.parse_cors_origins(None)
    assert "https://invisible-blush.vercel.app" in defaults
    assert "http://localhost:3000" in defaults
    assert "*" not in defaults

    assert app_config.parse_cors_origins("   ") == defaults

    # Comma-separated values trim whitespace, quotes, trailing slashes, and deduplicate
    parsed = app_config.parse_cors_origins(
        ' https://invisible-blush.vercel.app/ , "http://localhost:3000", http://localhost:3000/ , '
    )
    assert parsed == [
        "https://invisible-blush.vercel.app",
        "http://localhost:3000",
    ]

    # Verify registered CORSMiddleware never enables credentials with wildcard '*'
    cors_mw = [m for m in app.user_middleware if m.cls.__name__ == "CORSMiddleware"][0]
    assert "*" not in cors_mw.kwargs["allow_origins"]
    assert cors_mw.kwargs["allow_credentials"] is True


def test_jwt_requires_exp_and_rejects_expired_tokens(client):
    user = register_and_login(client, "jwt@example.com", "jwtuser")
    uid = str(user["user"]["id"])

    # Token missing 'exp' claim must be rejected
    no_exp_token = jwt.encode(
        {"sub": uid},
        app_config.SECRET_KEY,
        algorithm=app_config.ALGORITHM,
    )
    assert (
        client.get("/auth/me", headers={"Authorization": f"Bearer {no_exp_token}"}).status_code
        == 401
    )

    # Expired token must be rejected
    expired_token = jwt.encode(
        {"sub": uid, "exp": datetime.now(timezone.utc) - timedelta(minutes=5)},
        app_config.SECRET_KEY,
        algorithm=app_config.ALGORITHM,
    )
    assert (
        client.get("/auth/me", headers={"Authorization": f"Bearer {expired_token}"}).status_code
        == 401
    )


def test_match_events_do_not_inflate_on_repeated_recommendations(client):
    creator = register_and_login(client, "mc_inf@example.com", "mcinf")
    user = register_and_login(client, "mu_inf@example.com", "muinf")

    client.post(
        "/communities/",
        headers=creator["headers"],
        json={"name": "Pune Chess", "category": "chess", "city": "Pune"},
    )
    client.put(
        "/profile/me",
        headers=user["headers"],
        json={"interests": "chess", "city": "Pune"},
    )
    client.put(
        "/privacy/consents",
        headers=user["headers"],
        json={"interest_matching": True},
    )

    # Call recommendations 5 times repeatedly
    for _ in range(5):
        res = client.get("/matching/communities", headers=user["headers"])
        assert res.status_code == 200
        assert len(res.json()["recommendations"]) == 1

    summary = client.get("/impact/summary", headers=user["headers"]).json()
    assert summary["matches"]["unique_user_community_matches"] == 1
    assert summary["matches"]["recommendations_generated"] == 1
    assert summary["matches"]["unique_users_matched"] == 1
    assert summary["matches"]["total_recommendation_deliveries"] == 5
    assert summary["participation"]["confirmed_participations"] == 0


def test_support_request_fulfillment_owner_confirm_reject_and_conflict(client, db_session):
    owner = register_and_login(client, "sro@example.com", "srowner")
    other = register_and_login(client, "sro2@example.com", "srother")
    admin_auth = register_and_login(client, "srad@example.com", "sradmin")

    admin_user = db_session.query(User).filter(User.email == "srad@example.com").first()
    admin_user.is_admin = True
    db_session.commit()

    sr = client.post(
        "/support-requests/",
        headers=owner["headers"],
        json={"category": "music", "description": "Looking for acoustic jam peers."},
    ).json()

    # Cannot confirm/reject before marked fulfilled
    assert (
        client.post(
            f"/impact/support-requests/{sr['id']}/confirm-fulfillment",
            headers=owner["headers"],
            json={"confirmed": True},
        ).status_code
        == 400
    )

    # Admin marks as fulfilled (pending owner confirmation)
    adm_res = client.post(
        f"/impact/support-requests/{sr['id']}/fulfill",
        headers=admin_auth["headers"],
        json={"fulfillment_note": "Connected owner with acoustic circle."},
    )
    assert adm_res.status_code == 200
    assert adm_res.json()["status"] == "fulfilled"
    assert adm_res.json()["user_confirmed_fulfillment"] is False

    # Second fulfill attempt conflicts (409)
    assert (
        client.post(
            f"/impact/support-requests/{sr['id']}/fulfill",
            headers=admin_auth["headers"],
            json={"fulfillment_note": "Duplicate fulfillment attempt"},
        ).status_code
        == 409
    )

    # Non-owner (including admin) cannot confirm/reject on owner's behalf (404)
    assert (
        client.post(
            f"/impact/support-requests/{sr['id']}/confirm-fulfillment",
            headers=admin_auth["headers"],
            json={"confirmed": True},
        ).status_code
        == 404
    )
    assert (
        client.post(
            f"/impact/support-requests/{sr['id']}/confirm-fulfillment",
            headers=other["headers"],
            json={"confirmed": True},
        ).status_code
        == 404
    )

    # Owner rejects premature fulfillment -> reopens request
    rej_res = client.post(
        f"/impact/support-requests/{sr['id']}/confirm-fulfillment",
        headers=owner["headers"],
        json={"confirmed": False, "note": "Did not actually connect yet."},
    )
    assert rej_res.status_code == 200
    assert rej_res.json()["status"] == "open"
    assert rej_res.json()["user_confirmed_fulfillment"] is False

    # Owner fulfills and confirms directly
    own_res = client.post(
        f"/impact/support-requests/{sr['id']}/fulfill",
        headers=owner["headers"],
        json={"fulfillment_note": "Met with group and jammed!"},
    )
    assert own_res.status_code == 200
    assert own_res.json()["status"] == "fulfilled"
    assert own_res.json()["user_confirmed_fulfillment"] is True

    # Already confirmed -> 409 on further confirm/reject
    assert (
        client.post(
            f"/impact/support-requests/{sr['id']}/confirm-fulfillment",
            headers=owner["headers"],
            json={"confirmed": False},
        ).status_code
        == 409
    )


def test_community_null_name_and_unhandled_error_sanitization(client, monkeypatch):
    creator = register_and_login(client, "edgec@example.com", "edgecreator")
    comm = client.post(
        "/communities/",
        headers=creator["headers"],
        json={"name": "Valid Name"},
    ).json()

    # Explicitly sending null name returns 422 instead of 500 IntegrityError
    null_upd = client.put(
        f"/communities/{comm['id']}",
        headers=creator["headers"],
        json={"name": None},
    )
    assert null_upd.status_code == 422

    # Unhandled exception handler sanitizes error details
    def explode(*args, **kwargs):
        raise RuntimeError("postgresql://user:secret_pw@internal-host/db")

    import routers.community as community_router

    monkeypatch.setattr(community_router, "_get_active_community_or_404", explode)
    with TestClient(app, raise_server_exceptions=False) as safe_client:
        err_res = safe_client.get(
            f"/communities/{comm['id']}",
            headers={"Origin": "https://invisible-blush.vercel.app"},
        )
        assert err_res.status_code == 500
        assert err_res.json() == {"detail": "An internal error occurred"}
        assert "secret_pw" not in err_res.text
        assert (
            err_res.headers.get("access-control-allow-origin")
            == "https://invisible-blush.vercel.app"
        )
        assert err_res.headers.get("access-control-allow-credentials") == "true"


def test_startup_auto_migration_only_runs_when_enabled(monkeypatch):
    import main as main_module

    monkeypatch.delenv("RENDER", raising=False)
    monkeypatch.delenv("AUTO_RUN_MIGRATIONS", raising=False)
    assert main_module._should_auto_migrate() is False

    calls = []

    def fake_run(cmd, cwd=None, capture_output=None, text=None, check=None):
        calls.append((cmd, cwd))

        class _Result:
            returncode = 0

        return _Result()

    monkeypatch.setenv("RENDER", "true")
    monkeypatch.setattr(main_module.subprocess, "run", fake_run)
    assert main_module._should_auto_migrate() is True

    with TestClient(app):
        pass

    assert len(calls) == 1
    assert calls[0][0][-3:] == ["alembic", "upgrade", "head"]
