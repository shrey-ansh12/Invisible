from models.user import User
from tests.conftest import register_and_login


def test_resource_discovery_crud_filters_and_auth(client, db_session):
    regular = register_and_login(client, "user@example.com", "regularuser")
    admin_auth = register_and_login(client, "resadmin@example.com", "resadmin")
    admin_user = db_session.query(User).filter(User.email == "resadmin@example.com").first()
    admin_user.is_admin = True
    db_session.commit()

    # Unauthenticated & regular users cannot create resources
    payload = {
        "name": "Pune Community Library",
        "description": "Free quiet reading & meetup space",
        "category": "Learning",
        "city": "Pune",
        "address": "FC Road",
        "contact_info": "contact@library.example",
        "website": "https://library.example.org",
    }
    assert client.post("/resources/", json=payload).status_code in (401, 403)
    assert client.post("/resources/", headers=regular["headers"], json=payload).status_code == 403

    # Invalid website scheme rejected
    bad_url = dict(payload, website="javascript:alert(1)")
    assert client.post("/resources/", headers=admin_auth["headers"], json=bad_url).status_code == 422

    # Admin creates two resources
    r1 = client.post("/resources/", headers=admin_auth["headers"], json=payload)
    assert r1.status_code == 201
    res1 = r1.json()
    assert res1["created_by"] == admin_user.id
    assert res1["is_active"] is True

    r2 = client.post(
        "/resources/",
        headers=admin_auth["headers"],
        json={
            "name": "Mumbai Peer Helpline",
            "category": "Support",
            "city": "Mumbai",
            "website": "https://helpline.example.org",
        },
    )
    assert r2.status_code == 201
    res2 = r2.json()

    # List active resources
    all_res = client.get("/resources/")
    assert all_res.status_code == 200
    assert len(all_res.json()) == 2

    # Case-insensitive city and category filtering
    pune_res = client.get("/resources/", params={"city": "pune"})
    assert pune_res.status_code == 200
    assert [r["id"] for r in pune_res.json()] == [res1["id"]]

    support_res = client.get("/resources/", params={"category": "SUPPORT"})
    assert support_res.status_code == 200
    assert [r["id"] for r in support_res.json()] == [res2["id"]]

    both_res = client.get("/resources/", params={"city": "pune", "category": "learning"})
    assert both_res.status_code == 200
    assert len(both_res.json()) == 1

    none_res = client.get("/resources/", params={"city": "pune", "category": "support"})
    assert none_res.status_code == 200
    assert none_res.json() == []

    # Get by ID
    detail = client.get(f"/resources/{res1['id']}")
    assert detail.status_code == 200
    assert detail.json()["name"] == "Pune Community Library"
    assert client.get("/resources/99999").status_code == 404

    # Regular user cannot update or deactivate
    assert (
        client.put(
            f"/resources/{res1['id']}",
            headers=regular["headers"],
            json={"name": "Tampered"},
        ).status_code
        == 403
    )
    assert (
        client.delete(
            f"/resources/{res1['id']}",
            headers=regular["headers"],
        ).status_code
        == 403
    )

    # Admin updates resource
    upd = client.put(
        f"/resources/{res1['id']}",
        headers=admin_auth["headers"],
        json={"description": "Updated quiet reading space"},
    )
    assert upd.status_code == 200
    assert upd.json()["description"] == "Updated quiet reading space"

    # Admin soft-deactivates resource
    deact = client.delete(f"/resources/{res1['id']}", headers=admin_auth["headers"])
    assert deact.status_code == 200

    # Inactive resource is filtered out of list and detail
    assert client.get(f"/resources/{res1['id']}").status_code == 404
    remaining = client.get("/resources/").json()
    assert [r["id"] for r in remaining] == [res2["id"]]
