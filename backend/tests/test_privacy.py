from models.checkin import CheckIn
from models.membership import CommunityMembership
from models.privacy import ConsentAuditLog, PrivacyPreference
from models.profile import Profile
from models.support_request import SupportRequest
from models.user import User
from tests.conftest import register_and_login


def test_privacy_auth_enforcement(client):
    assert client.get("/privacy/deletion-policy").status_code == 200
    assert client.get("/privacy/consents").status_code in (401, 403)
    assert client.put("/privacy/consents", json={"interest_matching": True}).status_code in (401, 403)
    assert client.get("/privacy/consents/history").status_code in (401, 403)
    assert client.get("/privacy/preferences").status_code in (401, 403)
    assert client.put("/privacy/preferences", json={"default_checkin_private": True}).status_code in (401, 403)
    assert client.get("/privacy/export").status_code in (401, 403)
    assert client.request(
        "DELETE",
        "/privacy/account",
        json={"confirm": True, "confirmation_phrase": "DELETE MY ACCOUNT"},
    ).status_code in (401, 403)


def test_consents_defaults_updates_and_audit_history(client):
    auth = register_and_login(client, "consent@example.com", "consentuser")
    headers = auth["headers"]

    # Default consents: essential=True (required), optional=False
    res = client.get("/privacy/consents", headers=headers)
    assert res.status_code == 200
    consents = {c["category"]: c for c in res.json()["consents"]}
    assert consents["essential_account"]["granted"] is True
    assert consents["essential_account"]["is_required"] is True
    assert consents["interest_matching"]["granted"] is False
    assert consents["interest_matching"]["is_required"] is False
    assert consents["aggregated_insights"]["granted"] is False
    assert consents["aggregated_insights"]["is_required"] is False
    assert all(c["purpose"] for c in consents.values())

    # Cannot withdraw required essential_account consent
    bad_res = client.put(
        "/privacy/consents",
        headers=headers,
        json={"essential_account": False},
    )
    assert bad_res.status_code == 400

    # Grant optional consent, then withdraw it
    grant_res = client.put(
        "/privacy/consents",
        headers=headers,
        json={"interest_matching": True, "aggregated_insights": True},
    )
    assert grant_res.status_code == 200
    granted_map = {c["category"]: c for c in grant_res.json()["consents"]}
    assert granted_map["interest_matching"]["granted"] is True
    assert granted_map["interest_matching"]["granted_at"] is not None
    assert granted_map["aggregated_insights"]["granted"] is True

    withdraw_res = client.put(
        "/privacy/consents",
        headers=headers,
        json={"interest_matching": False},
    )
    assert withdraw_res.status_code == 200
    after_map = {c["category"]: c for c in withdraw_res.json()["consents"]}
    assert after_map["interest_matching"]["granted"] is False
    assert after_map["interest_matching"]["withdrawn_at"] is not None

    # Verify audit history recorded initial essential grant + optional grant/withdrawal
    hist_res = client.get("/privacy/consents/history", headers=headers)
    assert hist_res.status_code == 200
    history = hist_res.json()
    actions = [(h["category"], h["action"], h["previous_granted"], h["new_granted"]) for h in history]
    assert ("interest_matching", "withdrawn", True, False) in actions
    assert ("interest_matching", "granted", False, True) in actions
    assert ("aggregated_insights", "granted", False, True) in actions
    assert ("essential_account", "granted", None, True) in actions


def test_privacy_preferences_sync_and_checkin_default(client):
    auth = register_and_login(client, "prefs@example.com", "prefsuser")
    headers = auth["headers"]

    # Privacy-protective defaults
    pref_res = client.get("/privacy/preferences", headers=headers)
    assert pref_res.status_code == 200
    prefs = pref_res.json()
    assert prefs["default_checkin_private"] is True
    assert prefs["allow_interest_matching"] is False
    assert prefs["allow_aggregated_insights"] is False

    # Check-in omitting is_private uses default_checkin_private=True
    c1 = client.post("/checkin/", headers=headers, json={"mood": "calm"})
    assert c1.status_code == 201
    assert c1.json()["is_private"] is True

    # Essential actions still work with optional consents turned off
    p1 = client.put("/profile/me", headers=headers, json={"display_name": "Prefs User"})
    assert p1.status_code == 200
    sr1 = client.post(
        "/support-requests/",
        headers=headers,
        json={"description": "Looking for peer community options nearby."},
    )
    assert sr1.status_code == 201

    # Updating preferences syncs consent & audit log and updates default check-in visibility
    upd = client.put(
        "/privacy/preferences",
        headers=headers,
        json={"default_checkin_private": False, "allow_interest_matching": True},
    )
    assert upd.status_code == 200
    assert upd.json()["default_checkin_private"] is False
    assert upd.json()["allow_interest_matching"] is True

    consents = {
        c["category"]: c
        for c in client.get("/privacy/consents", headers=headers).json()["consents"]
    }
    assert consents["interest_matching"]["granted"] is True

    c2 = client.post("/checkin/", headers=headers, json={"mood": "open"})
    assert c2.status_code == 201
    assert c2.json()["is_private"] is False


def test_data_export_completeness_and_cross_user_isolation(client):
    user1 = register_and_login(client, "exp1@example.com", "exportuser1")
    user2 = register_and_login(client, "exp2@example.com", "exportuser2")

    # Populate user1 data
    client.put(
        "/profile/me",
        headers=user1["headers"],
        json={"display_name": "User One", "interests": "reading", "city": "Pune"},
    )
    client.post(
        "/checkin/",
        headers=user1["headers"],
        json={"mood": "reflective", "connection_need": "book club"},
    )
    client.post(
        "/support-requests/",
        headers=user1["headers"],
        json={"category": "books", "description": "Need a quiet reading group in Pune.", "city": "Pune"},
    )
    comm = client.post(
        "/communities/",
        headers=user2["headers"],
        json={"name": "Pune Readers", "city": "Pune"},
    ).json()
    client.post(f"/communities/{comm['id']}/join", headers=user1["headers"])
    client.put("/privacy/consents", headers=user1["headers"], json={"interest_matching": True})

    # Populate user2 private data that must NOT leak into user1's export
    client.put(
        "/profile/me",
        headers=user2["headers"],
        json={"display_name": "Secret User Two", "city": "Mumbai"},
    )
    client.post(
        "/checkin/",
        headers=user2["headers"],
        json={"mood": "private_u2", "connection_need": "user2_only_need"},
    )
    client.post(
        "/support-requests/",
        headers=user2["headers"],
        json={"description": "User two confidential request.", "city": "Mumbai"},
    )

    exp_res = client.get("/privacy/export", headers=user1["headers"])
    assert exp_res.status_code == 200
    raw = exp_res.text
    data = exp_res.json()

    assert data["account"]["email"] == "exp1@example.com"
    assert data["profile"]["display_name"] == "User One"
    assert len(data["check_ins"]) == 1
    assert data["check_ins"][0]["mood"] == "reflective"
    assert len(data["support_requests"]) == 1
    assert len(data["memberships"]) == 1
    assert data["memberships"][0]["community_name"] == "Pune Readers"
    assert len(data["consents"]) == 3
    assert len(data["consent_history"]) >= 2

    # Never leak password hashes, secrets, or user2's private info
    assert "hashed_password" not in raw
    assert "Secret User Two" not in raw
    assert "private_u2" not in raw
    assert "user2_only_need" not in raw
    assert "User two confidential request" not in raw


def test_account_deletion_confirmation_anonymization_and_revocation(client, db_session):
    user = register_and_login(client, "delme@example.com", "deleteme")
    other = register_and_login(client, "stay@example.com", "stayuser")

    # Populate user data and join a community created by user (with 'other' also a member)
    client.put(
        "/profile/me",
        headers=user["headers"],
        json={"display_name": "Delete Target", "bio": "Sensitive bio", "city": "Pune"},
    )
    client.post(
        "/checkin/",
        headers=user["headers"],
        json={"mood": "quiet", "connection_need": "Sensitive need"},
    )
    client.post(
        "/support-requests/",
        headers=user["headers"],
        json={
            "category": "peer-support",
            "description": "Personal story that should be redacted on deletion.",
            "city": "Pune",
            "is_anonymous": False,
        },
    )
    comm = client.post(
        "/communities/",
        headers=user["headers"],
        json={"name": "Shared Community", "category": "peer-support", "city": "Pune"},
    ).json()
    client.post(f"/communities/{comm['id']}/join", headers=user["headers"])
    client.post(f"/communities/{comm['id']}/join", headers=other["headers"])

    # Missing or wrong confirmation rejected
    assert (
        client.request(
            "DELETE",
            "/privacy/account",
            headers=user["headers"],
            json={"confirm": False, "confirmation_phrase": "DELETE MY ACCOUNT"},
        ).status_code
        == 400
    )
    assert (
        client.request(
            "DELETE",
            "/privacy/account",
            headers=user["headers"],
            json={"confirm": True, "confirmation_phrase": "wrong phrase"},
        ).status_code
        == 400
    )

    # Valid deletion succeeds
    del_res = client.request(
        "DELETE",
        "/privacy/account",
        headers=user["headers"],
        json={"confirm": True, "confirmation_phrase": "DELETE MY ACCOUNT"},
    )
    assert del_res.status_code == 200
    assert del_res.json()["account_revoked"] is True

    uid = user["user"]["id"]

    # Old JWT is immediately rejected
    assert client.get("/auth/me", headers=user["headers"]).status_code == 403
    assert client.get("/privacy/export", headers=user["headers"]).status_code == 403

    # Old email can no longer log in
    login_res = client.post(
        "/auth/login",
        json={"email": "delme@example.com", "password": "StrongPass123!"},
    )
    assert login_res.status_code == 401

    # DB checks: profile, check-ins, and preferences deleted
    assert db_session.query(Profile).filter(Profile.user_id == uid).count() == 0
    assert db_session.query(CheckIn).filter(CheckIn.user_id == uid).count() == 0
    assert db_session.query(PrivacyPreference).filter(PrivacyPreference.user_id == uid).count() == 0

    # Support request anonymized, non-PII fields retained
    sr = db_session.query(SupportRequest).filter(SupportRequest.user_id == uid).first()
    assert sr is not None
    assert sr.is_anonymous is True
    assert sr.description == "[redacted upon account deletion]"
    assert sr.category == "peer-support"
    assert sr.city == "Pune"

    # Deleted user's membership closed as 'left', other user's community & membership intact
    m_del = (
        db_session.query(CommunityMembership)
        .filter(CommunityMembership.user_id == uid)
        .first()
    )
    assert m_del.status == "left"
    assert m_del.left_at is not None

    other_memberships = client.get("/memberships/my", headers=other["headers"])
    assert other_memberships.status_code == 200
    assert len(other_memberships.json()) == 1
    assert other_memberships.json()[0]["community"]["name"] == "Shared Community"

    # User PII scrubbed & deleted_at populated
    db_user = db_session.query(User).filter(User.id == uid).first()
    assert db_user.is_active is False
    assert db_user.deleted_at is not None
    assert "delme@example.com" not in db_user.email
    assert db_user.username != "deleteme"

    # Consent audit log recorded withdrawal
    logs = db_session.query(ConsentAuditLog).filter(ConsentAuditLog.user_id == uid).all()
    assert any(l.category == "essential_account" and l.action == "withdrawn" for l in logs)
