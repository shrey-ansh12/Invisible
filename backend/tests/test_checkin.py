from tests.conftest import register_and_login


def test_checkin_boolean_privacy_and_isolation(client):
    user1 = register_and_login(client, "c1@example.com", "checkin1")
    user2 = register_and_login(client, "c2@example.com", "checkin2")

    # Default is_private=True
    res1 = client.post(
        "/checkin/",
        headers=user1["headers"],
        json={
            "mood": "calm",
            "interests": "books",
            "connection_need": "quiet book club",
        },
    )
    assert res1.status_code == 201
    assert res1.json()["is_private"] is True

    # Explicit is_private=False
    res2 = client.post(
        "/checkin/",
        headers=user1["headers"],
        json={
            "mood": "curious",
            "interests": "music",
            "connection_need": "jam session",
            "is_private": False,
        },
    )
    assert res2.status_code == 201
    assert res2.json()["is_private"] is False

    # User 2 check-in
    res3 = client.post(
        "/checkin/",
        headers=user2["headers"],
        json={"mood": "hopeful", "is_private": True},
    )
    assert res3.status_code == 201

    # Each user only sees their own check-ins
    my1 = client.get("/checkin/my", headers=user1["headers"])
    assert my1.status_code == 200
    assert len(my1.json()) == 2

    my2 = client.get("/checkin/my", headers=user2["headers"])
    assert my2.status_code == 200
    assert len(my2.json()) == 1
    assert my2.json()[0]["mood"] == "hopeful"


def test_checkin_requires_auth(client):
    assert client.post("/checkin/", json={"mood": "calm"}).status_code in (401, 403)
    assert client.get("/checkin/my").status_code in (401, 403)
