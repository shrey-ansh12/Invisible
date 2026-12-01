from tests.conftest import register_and_login


def test_support_request_create_and_isolation(client):
    user1 = register_and_login(client, "s1@example.com", "support1")
    user2 = register_and_login(client, "s2@example.com", "support2")

    res = client.post(
        "/support-requests/",
        headers=user1["headers"],
        json={
            "category": "peer-support",
            "description": "Looking for a weekend walking group nearby.",
            "city": "Pune",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["is_anonymous"] is True
    assert data["status"] == "open"
    assert data["city"] == "Pune"

    my1 = client.get("/support-requests/my", headers=user1["headers"])
    assert my1.status_code == 200
    assert len(my1.json()) == 1

    my2 = client.get("/support-requests/my", headers=user2["headers"])
    assert my2.status_code == 200
    assert len(my2.json()) == 0


def test_support_request_requires_auth(client):
    res = client.post(
        "/support-requests/",
        json={"description": "Need local community connection options."},
    )
    assert res.status_code in (401, 403)
    assert client.get("/support-requests/my").status_code in (401, 403)
