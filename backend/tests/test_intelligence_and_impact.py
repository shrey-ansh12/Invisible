from models.user import User
from tests.conftest import register_and_login


def _create_consented_user(client, idx: int, city: str = "Pune"):
    auth = register_and_login(client, f"intel{idx}@example.com", f"inteluser{idx}")
    client.put(
        "/profile/me",
        headers=auth["headers"],
        json={"city": city, "interests": "hiking"},
    )
    client.put(
        "/privacy/preferences",
        headers=auth["headers"],
        json={"allow_aggregated_insights": True},
    )
    return auth


def test_intelligence_consent_private_checkin_and_k_suppression(client):
    # Auth required
    assert client.get("/intelligence/connection-gaps").status_code in (401, 403)
    assert client.get("/intelligence/opportunity-radar").status_code in (401, 403)

    # 1. Create 5 consented users in Pune with open 'music' support requests (meets k=5)
    users = [_create_consented_user(client, i, city="Pune") for i in range(5)]
    for i, u in enumerate(users):
        res = client.post(
            "/support-requests/",
            headers=u["headers"],
            json={
                "category": "music",
                "description": f"Secret individual story {i} about music jams.",
                "city": "Pune",
            },
        )
        assert res.status_code == 201

    # 2. Same 1 user posts 6 open 'pottery' requests -> counts as 1 unique participant (< 5), MUST be suppressed
    for j in range(6):
        client.post(
            "/support-requests/",
            headers=users[0]["headers"],
            json={
                "category": "pottery",
                "description": f"Repeated pottery request {j} from single user.",
                "city": "Jaipur",
            },
        )

    # 3. 5 users post PRIVATE check-ins for 'yoga' -> MUST NEVER be included
    for u in users:
        client.post(
            "/checkin/",
            headers=u["headers"],
            json={"interests": "yoga", "is_private": True},
        )

    # 4. 5 UNCONSENTED users post open 'coding' requests -> MUST NEVER be included
    for i in range(5, 10):
        unconsented = register_and_login(client, f"noconsent{i}@example.com", f"noconsent{i}")
        client.post(
            "/support-requests/",
            headers=unconsented["headers"],
            json={
                "category": "coding",
                "description": "Unconsented coding meetup request.",
                "city": "Delhi",
            },
        )

    # 5. 5 consented users post PUBLIC check-ins for 'books' where an active community already exists
    client.post(
        "/communities/",
        headers=users[0]["headers"],
        json={"name": "Pune Book Club", "category": "books", "city": "Pune"},
    )
    for u in users:
        client.post(
            "/checkin/",
            headers=u["headers"],
            json={"interests": "books", "is_private": False},
        )

    gaps_res = client.get("/intelligence/connection-gaps", headers=users[0]["headers"])
    assert gaps_res.status_code == 200
    gaps_raw = gaps_res.text
    gaps_data = gaps_res.json()

    assert gaps_data["min_cohort_threshold"] == 5
    assert gaps_data["suppressed_cohorts_count"] >= 1

    returned_pairs = {(g["city"], g["category"]): g for g in gaps_data["gaps"]}
    assert ("Pune", "Music") in returned_pairs
    assert ("Pune", "Books") in returned_pairs
    assert returned_pairs[("Pune", "Music")]["demand_band"] == "5-9"
    assert returned_pairs[("Pune", "Music")]["demand_level"] == "moderate"
    assert returned_pairs[("Pune", "Music")]["unmet_gap"] is True
    assert returned_pairs[("Pune", "Books")]["active_communities_available"] == 1
    assert returned_pairs[("Pune", "Books")]["unmet_gap"] is False

    # Suppressed, private, unconsented, and PII strings must NEVER appear
    for forbidden in ("pottery", "Jaipur", "yoga", "coding", "Delhi", "Secret individual story", "inteluser0"):
        assert forbidden.lower() not in gaps_raw.lower()

    # Opportunity Radar detects Pune/Music (supply=0) and excludes Pune/Books (supply=1, moderate) & suppressed Jaipur/Pottery
    radar_res = client.get("/intelligence/opportunity-radar", headers=users[0]["headers"])
    assert radar_res.status_code == 200
    radar_data = radar_res.json()
    opps = radar_data["opportunities"]
    assert len(opps) == 1
    assert opps[0]["city"] == "Pune"
    assert opps[0]["category"] == "Music"
    assert opps[0]["opportunity_type"] == "missing_community"
    assert opps[0]["active_communities_count"] == 0
    assert "Music" in opps[0]["action_recommendation"]


def test_impact_tracker_participation_fulfillment_and_funnel_isolation(client, db_session):
    creator = register_and_login(client, "icreator@example.com", "icreator")
    member = register_and_login(client, "imember@example.com", "imember")
    outsider = register_and_login(client, "ioutsider@example.com", "ioutsider")
    admin_auth = register_and_login(client, "iadmin@example.com", "iadmin")

    admin_user = db_session.query(User).filter(User.email == "iadmin@example.com").first()
    admin_user.is_admin = True
    db_session.commit()

    # Create community, generate a match for member, then member joins
    comm = client.post(
        "/communities/",
        headers=creator["headers"],
        json={"name": "Pune Trail Walkers", "category": "hiking", "city": "Pune"},
    ).json()
    comm_id = comm["id"]

    client.put(
        "/profile/me",
        headers=member["headers"],
        json={"interests": "hiking", "city": "Pune"},
    )
    client.put(
        "/privacy/consents",
        headers=member["headers"],
        json={"interest_matching": True},
    )
    match_res = client.get("/matching/communities", headers=member["headers"])
    assert match_res.status_code == 200
    assert len(match_res.json()["recommendations"]) == 1

    # Join community (membership != participation!)
    assert client.post(f"/communities/{comm_id}/join", headers=member["headers"]).status_code == 201

    # Verify summary: signups=4, memberships=1, matches=1, confirmed_participation=0
    summary1 = client.get("/impact/summary", headers=creator["headers"]).json()
    assert summary1["signups"]["active_registered_users"] == 4
    assert summary1["memberships"]["active_memberships"] == 1
    assert summary1["matches"]["recommendations_generated"] == 1
    assert summary1["participation"]["confirmed_participations"] == 0

    # Outsider cannot record participation (403)
    part_payload = {
        "user_id": member["user"]["id"],
        "community_id": comm_id,
        "activity_title": "Sunday Morning Trail Walk",
        "activity_date": "2026-12-06",
        "notes": "Attended group orientation",
    }
    assert (
        client.post("/impact/participation", headers=outsider["headers"], json=part_payload).status_code
        == 403
    )

    # Cannot record participation for non-member (400)
    assert (
        client.post(
            "/impact/participation",
            headers=creator["headers"],
            json={**part_payload, "user_id": outsider["user"]["id"]},
        ).status_code
        == 400
    )

    # Creator records participation (initially unconfirmed)
    p_res = client.post("/impact/participation", headers=creator["headers"], json=part_payload)
    assert p_res.status_code == 201
    p_id = p_res.json()["id"]
    assert p_res.json()["user_confirmed"] is False

    # Duplicate attendance rejected (409)
    assert (
        client.post("/impact/participation", headers=creator["headers"], json=part_payload).status_code
        == 409
    )

    # Unconfirmed record is NOT counted as confirmed participation
    summary2 = client.get("/impact/summary", headers=creator["headers"]).json()
    assert summary2["participation"]["confirmed_participations"] == 0
    assert summary2["participation"]["pending_confirmation_records"] == 1

    # Creator/admin/outsider cannot confirm on behalf of participant (403)
    assert (
        client.post(f"/impact/participation/{p_id}/confirm", headers=creator["headers"]).status_code
        == 403
    )
    assert (
        client.post(f"/impact/participation/{p_id}/confirm", headers=admin_auth["headers"]).status_code
        == 403
    )

    # Participant confirms their own attendance
    conf_res = client.post(f"/impact/participation/{p_id}/confirm", headers=member["headers"])
    assert conf_res.status_code == 200
    assert conf_res.json()["user_confirmed"] is True
    assert conf_res.json()["confirmed_at"] is not None

    # Member sees their record in /impact/participation/my, outsider sees empty
    assert len(client.get("/impact/participation/my", headers=member["headers"]).json()) == 1
    assert client.get("/impact/participation/my", headers=outsider["headers"]).json() == []

    # Support request fulfillment & cross-user isolation
    sr = client.post(
        "/support-requests/",
        headers=member["headers"],
        json={"category": "hiking", "description": "Looking for a weekend walking group.", "city": "Pune"},
    ).json()

    # Outsider cannot fulfill or probe someone else's support request (404)
    assert (
        client.post(
            f"/impact/support-requests/{sr['id']}/fulfill",
            headers=outsider["headers"],
            json={"fulfillment_note": "Trying to access another user's request"},
        ).status_code
        == 404
    )

    # Owner fulfills with evidence and community reference
    ful_res = client.post(
        f"/impact/support-requests/{sr['id']}/fulfill",
        headers=member["headers"],
        json={
            "fulfillment_note": "Joined Pune Trail Walkers and attended Sunday walk.",
            "fulfilled_community_id": comm_id,
        },
    )
    assert ful_res.status_code == 200
    assert ful_res.json()["status"] == "fulfilled"
    assert ful_res.json()["user_confirmed_fulfillment"] is True
    assert ful_res.json()["fulfilled_community_id"] == comm_id

    # Final impact summary reflects real confirmed participation & fulfillment separately
    summary3 = client.get("/impact/summary", headers=member["headers"]).json()
    assert summary3["signups"]["active_registered_users"] == 4
    assert summary3["memberships"]["active_memberships"] == 1
    assert summary3["matches"]["recommendations_generated"] == 1
    assert summary3["participation"]["confirmed_participations"] == 1
    assert summary3["participation"]["pending_confirmation_records"] == 0
    assert summary3["participation"]["unique_confirmed_participants"] == 1
    assert summary3["fulfilled_requests"]["confirmed_fulfilled_requests"] == 1
    assert summary3["fulfilled_requests"]["open_support_requests"] == 0
