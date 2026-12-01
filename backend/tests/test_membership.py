from models.user import User
from tests.conftest import register_and_login


def test_membership_join_duplicate_leave_rejoin_and_history(client):
    creator = register_and_login(client, "mcreator@example.com", "mcreator")
    member = register_and_login(client, "member1@example.com", "member1")

    # Create active community
    comm_res = client.post(
        "/communities/",
        headers=creator["headers"],
        json={
            "name": "Morning Walkers",
            "description": "Early morning park walks",
            "category": "outdoors",
            "city": "Pune",
        },
    )
    assert comm_res.status_code == 201
    comm_id = comm_res.json()["id"]

    # Auth required for membership endpoints
    assert client.post(f"/communities/{comm_id}/join").status_code in (401, 403)
    assert client.delete(f"/communities/{comm_id}/leave").status_code in (401, 403)
    assert client.get("/memberships/my").status_code in (401, 403)
    assert client.get(f"/communities/{comm_id}/members").status_code in (401, 403)

    # Join active community
    join_res = client.post(f"/communities/{comm_id}/join", headers=member["headers"])
    assert join_res.status_code == 201
    m_data = join_res.json()
    assert m_data["community_id"] == comm_id
    assert m_data["user_id"] == member["user"]["id"]
    assert m_data["status"] == "active"
    assert m_data["left_at"] is None

    # Duplicate join rejected with 409 Conflict
    dup_res = client.post(f"/communities/{comm_id}/join", headers=member["headers"])
    assert dup_res.status_code == 409

    # Retrieve user's active memberships
    my_active = client.get("/memberships/my", headers=member["headers"])
    assert my_active.status_code == 200
    assert len(my_active.json()) == 1
    assert my_active.json()[0]["community"]["name"] == "Morning Walkers"

    # Leave community preserves history (status='left', left_at set)
    leave_res = client.delete(f"/communities/{comm_id}/leave", headers=member["headers"])
    assert leave_res.status_code == 200
    assert leave_res.json()["status"] == "left"
    assert leave_res.json()["left_at"] is not None

    # Leaving again when not active returns 404
    assert (
        client.delete(f"/communities/{comm_id}/leave", headers=member["headers"]).status_code
        == 404
    )

    # Active list is now empty, history (?status=left / ?status=all) preserves record
    assert client.get("/memberships/my", headers=member["headers"]).json() == []
    history = client.get("/memberships/my", params={"status": "all"}, headers=member["headers"])
    assert history.status_code == 200
    assert len(history.json()) == 1
    assert history.json()[0]["status"] == "left"

    # Rejoining reactivates membership cleanly without violating unique constraint
    rejoin = client.post(f"/communities/{comm_id}/join", headers=member["headers"])
    assert rejoin.status_code == 201
    assert rejoin.json()["id"] == m_data["id"]
    assert rejoin.json()["status"] == "active"
    assert rejoin.json()["left_at"] is None


def test_cannot_join_inactive_or_missing_community(client):
    creator = register_and_login(client, "cowner@example.com", "cowner")
    user = register_and_login(client, "joiner@example.com", "joiner")

    comm_res = client.post(
        "/communities/",
        headers=creator["headers"],
        json={"name": "Temporary Group", "city": "Pune"},
    )
    comm_id = comm_res.json()["id"]

    # Deactivate community
    assert client.delete(f"/communities/{comm_id}", headers=creator["headers"]).status_code == 200

    # Joining inactive community is rejected
    res = client.post(f"/communities/{comm_id}/join", headers=user["headers"])
    assert res.status_code == 400
    assert "inactive" in res.json()["detail"].lower()

    # Joining nonexistent community returns 404
    assert client.post("/communities/99999/join", headers=user["headers"]).status_code == 404


def test_community_members_authorization_and_privacy(client, db_session):
    creator = register_and_login(client, "owner@example.com", "commowner")
    member = register_and_login(client, "mem@example.com", "privmember")
    outsider = register_and_login(client, "out@example.com", "outsider")
    admin_auth = register_and_login(client, "madmin@example.com", "madmin")

    admin_user = db_session.query(User).filter(User.email == "madmin@example.com").first()
    admin_user.is_admin = True
    db_session.commit()

    # Member sets a display_name and sensitive bio/city on profile
    client.put(
        "/profile/me",
        headers=member["headers"],
        json={
            "display_name": "Quiet Star",
            "bio": "Private personal reflection",
            "city": "Secret City",
        },
    )

    comm_res = client.post(
        "/communities/",
        headers=creator["headers"],
        json={"name": "Art Circle", "category": "art", "city": "Pune"},
    )
    comm_id = comm_res.json()["id"]

    assert client.post(f"/communities/{comm_id}/join", headers=member["headers"]).status_code == 201

    # Non-creator member and outsider are forbidden from viewing member roster
    assert client.get(f"/communities/{comm_id}/members", headers=member["headers"]).status_code == 403
    assert client.get(f"/communities/{comm_id}/members", headers=outsider["headers"]).status_code == 403

    # Creator can view members without exposing private user info (email, bio, city, password)
    roster_res = client.get(f"/communities/{comm_id}/members", headers=creator["headers"])
    assert roster_res.status_code == 200
    roster = roster_res.json()
    assert len(roster) == 1
    entry = roster[0]
    assert entry["username"] == "privmember"
    assert entry["display_name"] == "Quiet Star"
    assert entry["status"] == "active"
    assert "email" not in entry
    assert "bio" not in entry
    assert "city" not in entry
    assert "hashed_password" not in entry

    # Admin can also view members
    admin_roster = client.get(f"/communities/{comm_id}/members", headers=admin_auth["headers"])
    assert admin_roster.status_code == 200
    assert len(admin_roster.json()) == 1
