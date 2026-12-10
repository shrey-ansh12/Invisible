from tests.conftest import register_and_login


def test_matching_requires_auth_and_defaults_disabled(client):
    assert client.get("/matching/communities").status_code in (401, 403)

    user = register_and_login(client, "mdef@example.com", "mdefault")
    res = client.get("/matching/communities", headers=user["headers"])
    assert res.status_code == 200
    body = res.json()
    assert body["matching_enabled"] is False
    assert body["recommendations"] == []
    assert body["total"] == 0
    assert "consent" in body["message"].lower()


def test_matching_with_consent_normalization_availability_and_withdrawal(client):
    creator = register_and_login(client, "mc@example.com", "mcreator")
    user = register_and_login(client, "mu@example.com", "muser")

    # Create communities: exact match + city + availability, partial match, and inactive
    c_best = client.post(
        "/communities/",
        headers=creator["headers"],
        json={
            "name": "Pune Trail Hikers",
            "description": "Weekend hiking and nature walks",
            "category": "  Hiking ",
            "city": "pune",
            "availability": {"days": ["weekends"], "time_slots": ["morning"]},
        },
    ).json()

    c_partial = client.post(
        "/communities/",
        headers=creator["headers"],
        json={
            "name": "Mumbai Outdoor Club",
            "description": "Hiking trips outside the city",
            "category": "Outdoor Hiking",
            "city": "Mumbai",
            "availability": {"days": ["tue"], "time_slots": ["evening"]},
        },
    ).json()

    c_inactive = client.post(
        "/communities/",
        headers=creator["headers"],
        json={
            "name": "Archived Hiking Group",
            "category": "Hiking",
            "city": "Pune",
        },
    ).json()
    client.delete(f"/communities/{c_inactive['id']}", headers=creator["headers"])

    # Set user profile with mixed case/whitespace interests, city, and availability
    client.put(
        "/profile/me",
        headers=user["headers"],
        json={
            "interests": "  HIKING ,  Book Club ; ",
            "city": "  Pune  ",
            "availability": {"days": ["sat"], "time_slots": ["flexible"]},
        },
    )

    # Grant consent
    client.put(
        "/privacy/consents",
        headers=user["headers"],
        json={"interest_matching": True},
    )

    res = client.get("/matching/communities", headers=user["headers"])
    assert res.status_code == 200
    data = res.json()
    assert data["matching_enabled"] is True
    assert data["total"] == 2
    recs = data["recommendations"]
    assert [r["community_id"] for r in recs] == [c_best["id"], c_partial["id"]]

    # Verify transparent scoring and reasons for top match:
    # Exact category (+50) + name/desc keyword 'hiking' (+5) + city (+25) + day (+8) + slot (+7) = 95
    top = recs[0]
    assert top["relevance_score"] == 95
    assert any("category" in reason.lower() for reason in top["match_reasons"])
    assert any("city" in reason.lower() for reason in top["match_reasons"])
    assert any("schedule aligns" in reason.lower() for reason in top["match_reasons"])
    assert any("time slot aligns" in reason.lower() for reason in top["match_reasons"])

    # Inactive community must be excluded
    assert c_inactive["id"] not in [r["community_id"] for r in recs]

    # Withdraw consent -> recommendations immediately blocked
    client.put(
        "/privacy/consents",
        headers=user["headers"],
        json={"interest_matching": False},
    )
    after = client.get("/matching/communities", headers=user["headers"])
    assert after.status_code == 200
    assert after.json()["matching_enabled"] is False
    assert after.json()["recommendations"] == []
    assert after.json()["total"] == 0


def test_private_checkins_and_support_requests_never_used(client):
    creator = register_and_login(client, "pc@example.com", "pcreator")
    user = register_and_login(client, "pu@example.com", "puser")

    chess_comm = client.post(
        "/communities/",
        headers=creator["headers"],
        json={"name": "Chess Club", "category": "chess", "city": "Pune"},
    ).json()
    gardening_comm = client.post(
        "/communities/",
        headers=creator["headers"],
        json={"name": "Gardening Circle", "category": "gardening", "city": "Pune"},
    ).json()

    # Private check-in mentioning chess + support request mentioning chess must NOT be used
    client.post(
        "/checkin/",
        headers=user["headers"],
        json={"interests": "chess", "connection_need": "chess", "is_private": True},
    )
    client.post(
        "/support-requests/",
        headers=user["headers"],
        json={"category": "chess", "description": "Looking for chess partners in Pune."},
    )
    client.put(
        "/profile/me",
        headers=user["headers"],
        json={"interests": "gardening", "city": "Pune"},
    )
    client.put(
        "/privacy/preferences",
        headers=user["headers"],
        json={"allow_interest_matching": True},
    )

    res = client.get("/matching/communities", headers=user["headers"])
    assert res.status_code == 200
    ids = [r["community_id"] for r in res.json()["recommendations"]]
    assert gardening_comm["id"] in ids
    assert chess_comm["id"] not in ids


def test_empty_interests_cross_user_isolation_and_pagination(client):
    creator = register_and_login(client, "iso_c@example.com", "isocreator")
    user_a = register_and_login(client, "iso_a@example.com", "isousera")
    user_b = register_and_login(client, "iso_b@example.com", "isouserb")

    # Create 3 communities in category 'art'
    created_ids = []
    for idx in range(3):
        c = client.post(
            "/communities/",
            headers=creator["headers"],
            json={"name": f"Art Studio {idx}", "category": "art", "city": "Pune"},
        ).json()
        created_ids.append(c["id"])

    # Enable consent for user_a with empty interests -> returns empty recommendations
    client.put(
        "/privacy/consents",
        headers=user_a["headers"],
        json={"interest_matching": True},
    )
    # User B has 'art' interests, which must NEVER bleed into User A
    client.put(
        "/profile/me",
        headers=user_b["headers"],
        json={"display_name": "Hidden User B", "interests": "art", "city": "Pune"},
    )
    client.put(
        "/privacy/consents",
        headers=user_a["headers"],
        json={"interest_matching": True},
    )

    empty_res = client.get("/matching/communities", headers=user_a["headers"])
    assert empty_res.status_code == 200
    assert empty_res.json()["matching_enabled"] is True
    assert empty_res.json()["recommendations"] == []
    assert empty_res.json()["total"] == 0

    # Add interests for user_a and test pagination (limit=2, offset=0 then offset=2)
    client.put(
        "/profile/me",
        headers=user_a["headers"],
        json={"interests": "art", "city": "Pune"},
    )
    page1 = client.get(
        "/matching/communities",
        params={"limit": 2, "offset": 0},
        headers=user_a["headers"],
    ).json()
    page2 = client.get(
        "/matching/communities",
        params={"limit": 2, "offset": 2},
        headers=user_a["headers"],
    ).json()

    assert page1["total"] == 3
    assert len(page1["recommendations"]) == 2
    assert page2["total"] == 3
    assert len(page2["recommendations"]) == 1
    returned_ids = [r["community_id"] for r in page1["recommendations"] + page2["recommendations"]]
    assert sorted(returned_ids) == sorted(created_ids)
    assert "Hidden User B" not in str(page1)


def test_deterministic_intent_matching_and_upcoming_charity_events(client):
    creator = register_and_login(client, "intent_c@example.com", "intentcreator")
    user = register_and_login(client, "intent_u@example.com", "intentuser")

    study_comm = client.post(
        "/communities/",
        headers=creator["headers"],
        json={
            "name": "Munich International Library Table",
            "description": "Calm peer sessions and orientation",
            "category": "Study Buddy",
            "city": "Munich",
        },
    ).json()

    # Non-overlapping literal keywords ("just arrived", "grandfather smartphone")
    digital_comm = client.post(
        "/communities/",
        headers=creator["headers"],
        json={
            "name": "Silver Bridge Helpers",
            "description": "Patient digital guidance for seniors with portals",
            "category": "Digital Assistance",
            "city": "Munich",
        },
    ).json()

    upcoming_ev = client.post(
        "/charity-events/",
        headers=creator["headers"],
        json={
            "title": "Newcomer Warmth & Library Welcome Drive",
            "description": "Help organize warm scarves and university welcome kits",
            "event_date": "2027-02-14",
            "event_time": "10:00 AM",
            "location": "Munich Central Library",
            "event_type": "Volunteering",
            "cause": "Newcomer support",
            "organization_mode": "collaborative",
            "community_ids": [study_comm["id"]],
        },
    ).json()

    past_ev = client.post(
        "/charity-events/",
        headers=creator["headers"],
        json={
            "title": "Completed Munich Cleanup",
            "description": "Past park cleanup",
            "event_date": "2025-10-01",
            "event_time": "09:00 AM",
            "location": "Munich Park",
            "event_type": "Community Cleanup",
            "cause": "Neighborhood care",
            "organization_mode": "independent",
        },
    ).json()
    client.put(
        f"/charity-events/{past_ev['id']}",
        headers=creator["headers"],
        json={"status": "completed"},
    )

    # User writes natural everyday phrases rather than exact "Study Buddy" category name
    client.put(
        "/profile/me",
        headers=user["headers"],
        json={
            "interests": "just arrived abroad, registration help, grandfather smartphone",
            "city": "Munich",
        },
    )
    client.put(
        "/privacy/consents",
        headers=user["headers"],
        json={"interest_matching": True},
    )

    res = client.get("/matching/communities", headers=user["headers"])
    assert res.status_code == 200
    body = res.json()
    assert body["matching_enabled"] is True

    rec_ids = [r["community_id"] for r in body["recommendations"]]
    assert study_comm["id"] in rec_ids
    assert digital_comm["id"] in rec_ids
    assert any(
        "intent alignment" in reason.lower()
        for r in body["recommendations"]
        for reason in r["match_reasons"]
    )

    # Upcoming relevant charity event included; completed event excluded
    ev_ids = [e["event_id"] for e in body["recommended_events"]]
    assert upcoming_ev["id"] in ev_ids
    assert past_ev["id"] not in ev_ids
    matched_ev = next(e for e in body["recommended_events"] if e["event_id"] == upcoming_ev["id"])
    assert matched_ev["relevance_score"] > 0
    assert matched_ev["match_reasons"]

    # Withdrawing consent must hide both community and event recommendations
    client.put(
        "/privacy/consents",
        headers=user["headers"],
        json={"interest_matching": False},
    )
    revoked = client.get("/matching/communities", headers=user["headers"]).json()
    assert revoked["matching_enabled"] is False
    assert revoked["recommendations"] == []
    assert revoked["recommended_events"] == []
