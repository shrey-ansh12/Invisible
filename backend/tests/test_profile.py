from tests.conftest import register_and_login


def test_profile_lifecycle(client):
    auth = register_and_login(client, "prof@example.com", "profuser")
    headers = auth["headers"]

    # Initially missing
    assert client.get("/profile/me", headers=headers).status_code == 404

    # Create via PUT
    put_res = client.put(
        "/profile/me",
        headers=headers,
        json={
            "display_name": "Prof User",
            "bio": "Looking for hiking groups",
            "interests": "hiking, photography",
            "city": "Pune",
        },
    )
    assert put_res.status_code == 200
    body = put_res.json()
    assert body["display_name"] == "Prof User"
    assert body["city"] == "Pune"

    # Partial update via PUT
    patch_res = client.put(
        "/profile/me",
        headers=headers,
        json={"city": "Bengaluru"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["city"] == "Bengaluru"
    assert patch_res.json()["display_name"] == "Prof User"

    # Fetch via GET
    get_res = client.get("/profile/me", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["interests"] == "hiking, photography"


def test_profile_requires_auth(client):
    assert client.get("/profile/me").status_code in (401, 403)
    assert client.put("/profile/me", json={"city": "Pune"}).status_code in (401, 403)
