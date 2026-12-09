from tests.conftest import register_and_login


def test_create_and_browse_independent_and_collaborative_charity_events(client):
    organizer = register_and_login(client, "org_ce@example.com", "orgce")
    volunteer = register_and_login(client, "vol_ce@example.com", "volce")

    # Create two active communities to collaborate with
    comm1 = client.post(
        "/communities/",
        headers=organizer["headers"],
        json={"name": "Munich Study Circle", "category": "study", "city": "Munich"},
    ).json()
    comm2 = client.post(
        "/communities/",
        headers=organizer["headers"],
        json={"name": "Isar Walkers", "category": "walking", "city": "Munich"},
    ).json()

    # Collaborative event without NGO or communities is rejected (422)
    invalid_collab = client.post(
        "/charity-events/",
        headers=organizer["headers"],
        json={
            "title": "Invalid Collab Event",
            "event_date": "2026-12-22",
            "event_time": "10:00 AM",
            "location": "Munich",
            "event_type": "Volunteering",
            "cause": "Community outreach",
            "organization_mode": "collaborative",
        },
    )
    assert invalid_collab.status_code == 422

    # Invalid community ID is rejected (400)
    bad_comm = client.post(
        "/charity-events/",
        headers=organizer["headers"],
        json={
            "title": "Bad Community Link",
            "event_date": "2026-12-22",
            "event_time": "10:00 AM",
            "location": "Munich",
            "event_type": "Volunteering",
            "cause": "Community outreach",
            "organization_mode": "collaborative",
            "community_ids": [999999],
        },
    )
    assert bad_comm.status_code == 400

    # Create independent event
    ind_res = client.post(
        "/charity-events/",
        headers=organizer["headers"],
        json={
            "title": "Independent Park Cleanup",
            "description": "Morning cleanup walk along the river.",
            "event_date": "2026-12-21",
            "event_time": "09:00 AM",
            "location": "English Garden, Munich",
            "event_type": "Community Cleanup",
            "cause": "Neighborhood care",
            "organization_mode": "independent",
        },
    )
    assert ind_res.status_code == 201, ind_res.text
    ind_data = ind_res.json()
    assert ind_data["status"] == "upcoming"
    assert ind_data["organization_mode"] == "independent"
    assert ind_data["collaborating_communities"] == []
    assert ind_data["partner_ngo_name"] is None
    assert ind_data["participant_count"] == 0

    # Create collaborative event with multiple communities + NGO partner
    collab_res = client.post(
        "/charity-events/",
        headers=organizer["headers"],
        json={
            "title": "Winter Essentials & Food Drive",
            "description": "Packing winter coats and warm meal kits.",
            "event_date": "2026-12-24",
            "event_time": "11:00 AM",
            "location": "Giesing Hall, Munich",
            "event_type": "Food & Essentials Drive",
            "cause": "Winter warmth & food security",
            "organization_mode": "collaborative",
            "partner_ngo_name": "Warmth Care NGO",
            "community_ids": [comm1["id"], comm2["id"], comm1["id"]],
        },
    )
    assert collab_res.status_code == 201, collab_res.text
    collab_data = collab_res.json()
    assert collab_data["organization_mode"] == "collaborative"
    assert collab_data["partner_ngo_name"] == "Warmth Care NGO"
    assert [c["id"] for c in collab_data["collaborating_communities"]] == [
        comm1["id"],
        comm2["id"],
    ]

    # Browse & filter events
    all_events = client.get("/charity-events/", headers=volunteer["headers"])
    assert all_events.status_code == 200
    assert len(all_events.json()) == 2

    filtered = client.get(
        "/charity-events/",
        params={"event_type": "Food", "location": "Giesing"},
        headers=volunteer["headers"],
    )
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1
    assert filtered.json()[0]["id"] == collab_data["id"]

    # Detail endpoint
    detail = client.get(
        f"/charity-events/{collab_data['id']}",
        headers=volunteer["headers"],
    )
    assert detail.status_code == 200
    assert detail.json()["partner_ngo_name"] == "Warmth Care NGO"
    assert len(detail.json()["collaborating_communities"]) == 2


def test_join_leave_manage_cancel_and_participant_privacy(client):
    organizer = register_and_login(client, "org2_ce@example.com", "org2ce")
    volunteer = register_and_login(client, "vol2_ce@example.com", "vol2ce")
    other = register_and_login(client, "oth2_ce@example.com", "oth2ce")

    # Give volunteer a profile display_name + bio, and a private check-in
    client.put(
        "/profile/me",
        headers=volunteer["headers"],
        json={"display_name": "Volunteer V", "bio": "Private bio text"},
    )
    client.post(
        "/checkin/",
        headers=volunteer["headers"],
        json={"mood": "anxious", "interests": "secret topic", "is_private": True},
    )

    ev = client.post(
        "/charity-events/",
        headers=organizer["headers"],
        json={
            "title": "Senior Digital Helpdesk",
            "description": "Assist seniors with video calls.",
            "event_date": "2026-12-28",
            "event_time": "02:00 PM",
            "location": "City Library, Munich",
            "event_type": "Digital Literacy Volunteering",
            "cause": "Senior digital inclusion",
            "organization_mode": "collaborative",
            "partner_ngo_name": "Silver Bridge NGO",
        },
    ).json()

    # Volunteer joins
    joined = client.post(
        f"/charity-events/{ev['id']}/join",
        headers=volunteer["headers"],
        json={"role": "Tech Mentor"},
    )
    assert joined.status_code == 200
    assert joined.json()["participant_count"] == 1
    assert joined.json()["is_joined"] is True

    # Duplicate join returns 409
    dup = client.post(
        f"/charity-events/{ev['id']}/join",
        headers=volunteer["headers"],
    )
    assert dup.status_code == 409

    # Non-organizer cannot edit, cancel, or view participants
    assert (
        client.put(
            f"/charity-events/{ev['id']}",
            headers=other["headers"],
            json={"title": "Hacked Title"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/charity-events/{ev['id']}/cancel",
            headers=other["headers"],
        ).status_code
        == 403
    )
    assert (
        client.get(
            f"/charity-events/{ev['id']}/participants",
            headers=volunteer["headers"],
        ).status_code
        == 403
    )

    # Organizer views participants without sensitive info (no email, bio, or private check-in)
    roster = client.get(
        f"/charity-events/{ev['id']}/participants",
        headers=organizer["headers"],
    )
    assert roster.status_code == 200
    assert len(roster.json()) == 1
    entry = roster.json()[0]
    assert entry["username"] == "vol2ce"
    assert entry["display_name"] == "Volunteer V"
    assert entry["role"] == "Tech Mentor"
    assert "email" not in entry
    assert "hashed_password" not in entry
    assert "bio" not in entry
    assert "vol2_ce@example.com" not in roster.text
    assert "Private bio text" not in roster.text
    assert "secret topic" not in roster.text

    # Volunteer leaves and re-joins
    left = client.delete(
        f"/charity-events/{ev['id']}/leave",
        headers=volunteer["headers"],
    )
    assert left.status_code == 200
    assert left.json()["participant_count"] == 0
    assert left.json()["is_joined"] is False

    rejoin = client.post(
        f"/charity-events/{ev['id']}/join",
        headers=volunteer["headers"],
    )
    assert rejoin.status_code == 200
    assert rejoin.json()["participant_count"] == 1

    # Organizer edits event
    edited = client.put(
        f"/charity-events/{ev['id']}",
        headers=organizer["headers"],
        json={"title": "Senior Digital & Telehealth Helpdesk"},
    )
    assert edited.status_code == 200
    assert edited.json()["title"] == "Senior Digital & Telehealth Helpdesk"

    # Organizer cancels event -> joining blocked, double cancel blocked
    cancelled = client.post(
        f"/charity-events/{ev['id']}/cancel",
        headers=organizer["headers"],
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"

    assert (
        client.post(
            f"/charity-events/{ev['id']}/join",
            headers=other["headers"],
        ).status_code
        == 400
    )
    assert (
        client.post(
            f"/charity-events/{ev['id']}/cancel",
            headers=organizer["headers"],
        ).status_code
        == 409
    )


def test_charity_events_auth_and_completed_status_rules(client):
    # Unauthenticated mutation endpoints fail
    assert client.post("/charity-events/", json={}).status_code in (401, 403)
    assert client.post("/charity-events/1/join").status_code in (401, 403)
    assert client.get("/charity-events/1/participants").status_code in (401, 403)

    organizer = register_and_login(client, "org3_ce@example.com", "org3ce")
    ev = client.post(
        "/charity-events/",
        headers=organizer["headers"],
        json={
            "title": "Youth Coding Workshop",
            "event_date": "2026-12-30",
            "event_time": "04:00 PM",
            "location": "Berlin Hub",
            "event_type": "Skill & Career Workshop",
            "cause": "Youth tech mentoring",
            "organization_mode": "independent",
        },
    ).json()

    # Mark completed
    done = client.put(
        f"/charity-events/{ev['id']}",
        headers=organizer["headers"],
        json={"status": "completed"},
    )
    assert done.status_code == 200
    assert done.json()["status"] == "completed"

    # Completed event cannot be cancelled
    assert (
        client.post(
            f"/charity-events/{ev['id']}/cancel",
            headers=organizer["headers"],
        ).status_code
        == 409
    )
