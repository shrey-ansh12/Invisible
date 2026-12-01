from models.community import Community
from models.user import User
from tests.conftest import register_and_login


def test_community_crud_and_creator_authorization(client):
    creator = register_and_login(client, "creator@example.com", "creator")
    other = register_and_login(client, "other@example.com", "otheruser")

    create_res = client.post(
        "/communities/",
        headers=creator["headers"],
        json={
            "name": "Quiet Readers",
            "description": "Silent reading meetups",
            "category": "books",
            "city": "Pune",
        },
    )
    assert create_res.status_code == 201
    comm = create_res.json()
    comm_id = comm["id"]
    assert comm["created_by"] == creator["user"]["id"]
    assert comm["is_active"] is True

    # Public discovery works
    list_res = client.get("/communities/")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    get_res = client.get(f"/communities/{comm_id}")
    assert get_res.status_code == 200
    assert get_res.json()["name"] == "Quiet Readers"

    # Another non-admin user cannot update or delete
    forbidden_put = client.put(
        f"/communities/{comm_id}",
        headers=other["headers"],
        json={"name": "Hijacked Name"},
    )
    assert forbidden_put.status_code == 403

    forbidden_del = client.delete(
        f"/communities/{comm_id}",
        headers=other["headers"],
    )
    assert forbidden_del.status_code == 403

    # Creator can update
    update_res = client.put(
        f"/communities/{comm_id}",
        headers=creator["headers"],
        json={"name": "Quiet Readers Club"},
    )
    assert update_res.status_code == 200
    assert update_res.json()["name"] == "Quiet Readers Club"

    # Creator can soft-delete
    del_res = client.delete(f"/communities/{comm_id}", headers=creator["headers"])
    assert del_res.status_code == 200

    # Soft-deleted community is hidden from get and list
    assert client.get(f"/communities/{comm_id}").status_code == 404
    assert client.get("/communities/").json() == []


def test_admin_can_manage_any_and_legacy_communities(client, db_session):
    regular = register_and_login(client, "reg@example.com", "reguser")
    admin_auth = register_and_login(client, "admin@example.com", "adminuser")

    admin_user = db_session.query(User).filter(User.email == "admin@example.com").first()
    admin_user.is_admin = True
    db_session.commit()

    # Legacy community with created_by=None
    legacy = Community(
        name="Legacy Circle",
        description="Pre-existing community",
        category="general",
        city="Mumbai",
        created_by=None,
        is_active=True,
    )
    db_session.add(legacy)
    db_session.commit()
    db_session.refresh(legacy)

    # Non-admin cannot modify legacy community
    assert (
        client.put(
            f"/communities/{legacy.id}",
            headers=regular["headers"],
            json={"name": "Blocked"},
        ).status_code
        == 403
    )

    # Admin can update and deactivate legacy community
    admin_put = client.put(
        f"/communities/{legacy.id}",
        headers=admin_auth["headers"],
        json={"name": "Legacy Circle Updated"},
    )
    assert admin_put.status_code == 200
    assert admin_put.json()["name"] == "Legacy Circle Updated"

    admin_del = client.delete(
        f"/communities/{legacy.id}",
        headers=admin_auth["headers"],
    )
    assert admin_del.status_code == 200
