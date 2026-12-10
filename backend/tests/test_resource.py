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


def test_external_listing_fields_filters_and_partner_guard(client, db_session):
    admin_auth = register_and_login(client, "extadmin@example.com", "extadmin")
    admin_user = db_session.query(User).filter(User.email == "extadmin@example.com").first()
    admin_user.is_admin = True

    creator_auth = register_and_login(client, "extcreator@example.com", "extcreator")
    creator_user = db_session.query(User).filter(User.email == "extcreator@example.com").first()
    db_session.commit()

    # Reject bad source_url scheme, half coordinates, and invalid verification_status
    base = {
        "name": "Noida Sample Library",
        "city": "Noida",
        "state_region": "Uttar Pradesh",
        "website": "https://library.example.org",
    }
    assert (
        client.post(
            "/resources/",
            headers=admin_auth["headers"],
            json=dict(base, source_url="ftp://invalid.example.org"),
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/resources/",
            headers=admin_auth["headers"],
            json=dict(base, latitude=28.5355),
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/resources/",
            headers=admin_auth["headers"],
            json=dict(base, verification_status="confirmed_by_rumor"),
        ).status_code
        == 422
    )

    # Admin creates verified listing (defaults is_official_partner=False)
    created1 = client.post(
        "/resources/",
        headers=admin_auth["headers"],
        json={
            "name": "Sector 15 Reading Hall",
            "description": "Public library and reading room in Noida",
            "category": "Library",
            "city": "Noida",
            "state_region": "Uttar Pradesh",
            "country": "India",
            "address": "Sector 15, Noida",
            "website": "https://npl.example.org",
            "source_url": "https://npl.example.org/contact",
            "external_slug": "in-up-noida-reading-hall",
            "source_type": "external_public",
            "organization_kind": "library",
            "verification_status": "verified",
            "verified_at": "2026-12-10T00:00:00Z",
            "volunteer_info": "Weekend reading volunteers welcomed",
            "latitude": 28.5847,
            "longitude": 77.3112,
        },
    )
    assert created1.status_code == 201
    item1 = created1.json()
    assert item1["is_official_partner"] is False
    assert item1["source_type"] == "external_public"
    assert item1["verification_status"] == "verified"
    assert item1["state_region"] == "Uttar Pradesh"
    assert item1["country"] == "India"
    assert item1["external_slug"] == "in-up-noida-reading-hall"

    # Duplicate external_slug returns 409 Conflict
    dup = client.post(
        "/resources/",
        headers=admin_auth["headers"],
        json=dict(base, external_slug="in-up-noida-reading-hall"),
    )
    assert dup.status_code == 409

    # Create a second partial Greater Noida listing
    created2 = client.post(
        "/resources/",
        headers=admin_auth["headers"],
        json={
            "name": "Knowledge Park Welfare Hub",
            "category": "Mental Health",
            "city": "Greater Noida",
            "state_region": "Uttar Pradesh",
            "country": "India",
            "external_slug": "in-up-gn-welfare-hub",
            "source_type": "external_public",
            "organization_kind": "ngo",
            "verification_status": "partial",
            "source_url": "https://rfs.example.org/contact",
        },
    )
    assert created2.status_code == 201
    item2 = created2.json()

    # Query filters: state_region, organization_kind, verification_status, q
    by_state = client.get("/resources/", params={"state_region": "uttar pradesh"}).json()
    assert len(by_state) == 2

    by_kind = client.get("/resources/", params={"organization_kind": "LIBRARY"}).json()
    assert [r["id"] for r in by_kind] == [item1["id"]]

    by_status = client.get("/resources/", params={"verification_status": "partial"}).json()
    assert [r["id"] for r in by_status] == [item2["id"]]

    by_q = client.get("/resources/", params={"q": "reading volunteers"}).json()
    assert [r["id"] for r in by_q] == [item1["id"]]

    # Non-admin creator of a resource cannot elevate is_official_partner=True
    from models.resource import Resource

    db_item = db_session.query(Resource).filter(Resource.id == item2["id"]).first()
    db_item.created_by = creator_user.id
    db_session.commit()

    non_admin_partner_attempt = client.put(
        f"/resources/{item2['id']}",
        headers=creator_auth["headers"],
        json={"is_official_partner": True},
    )
    assert non_admin_partner_attempt.status_code == 403

    # Non-admin creator CAN still update allowed fields without touching is_official_partner
    non_admin_edit = client.put(
        f"/resources/{item2['id']}",
        headers=creator_auth["headers"],
        json={"description": "Community welfare center in Knowledge Park"},
    )
    assert non_admin_edit.status_code == 200
    assert non_admin_edit.json()["is_official_partner"] is False

    # Admin can explicitly set or clear is_official_partner when authorized
    admin_partner_set = client.put(
        f"/resources/{item2['id']}",
        headers=admin_auth["headers"],
        json={"is_official_partner": True},
    )
    assert admin_partner_set.status_code == 200
    assert admin_partner_set.json()["is_official_partner"] is True


def test_legacy_resources_not_classified_as_external_listings(client, db_session):
    from sqlalchemy import text

    admin_auth = register_and_login(client, "legacyadmin@example.com", "legacyadmin")
    admin_user = db_session.query(User).filter(User.email == "legacyadmin@example.com").first()
    admin_user.is_admin = True
    db_session.commit()

    # 1. Simulate a pre-existing/legacy row inserted without specifying new columns
    #    (relying purely on SQL server_defaults just like existing rows during Alembic upgrade)
    db_session.execute(
        text(
            "INSERT INTO resources (name, category, city, address, website, created_by, is_active) "
            "VALUES (:name, :category, :city, :address, :website, :created_by, 1)"
        ),
        {
            "name": "TUM International Buddy Desk",
            "category": "University Onboarding",
            "city": "Munich",
            "address": "Arcisstr. 21, Munich",
            "website": "https://tum-welcome.example.org",
            "created_by": admin_user.id,
        },
    )
    db_session.commit()

    # 2. Admin creates another internal resource using only legacy API fields
    legacy_post = client.post(
        "/resources/",
        headers=admin_auth["headers"],
        json={
            "name": "Stadtbibliothek Senior Helpdesk",
            "category": "Digital Assistance",
            "city": "Munich",
        },
    )
    assert legacy_post.status_code == 201
    legacy_body = legacy_post.json()
    assert legacy_body["source_type"] == "invisible_curated"
    assert legacy_body["source_type"] != "external_public"
    assert legacy_body["country"] is None
    assert legacy_body["is_official_partner"] is False
    assert legacy_body["verification_status"] == "needs_verification"

    # 3. Admin creates an explicit external public listing
    ext_post = client.post(
        "/resources/",
        headers=admin_auth["headers"],
        json={
            "name": "Noida Public Library",
            "category": "Library",
            "city": "Noida",
            "state_region": "Uttar Pradesh",
            "country": "India",
            "source_type": "external_public",
            "verification_status": "verified",
            "external_slug": "in-up-noida-public-library",
        },
    )
    assert ext_post.status_code == 201
    ext_id = ext_post.json()["id"]

    # Default GET /resources/ preserves all active records (legacy + external)
    all_rows = client.get("/resources/").json()
    names = {r["name"]: r for r in all_rows}
    assert "TUM International Buddy Desk" in names
    assert names["TUM International Buddy Desk"]["source_type"] == "invisible_curated"
    assert names["TUM International Buddy Desk"]["country"] is None
    assert names["TUM International Buddy Desk"]["is_official_partner"] is False

    # Filtering explicitly for external_public excludes legacy rows
    only_external = client.get("/resources/", params={"source_type": "external_public"}).json()
    assert [r["id"] for r in only_external] == [ext_id]

    # Filtering for invisible_curated returns only the non-external curated/legacy rows
    only_curated = client.get("/resources/", params={"source_type": "invisible_curated"}).json()
    assert sorted(r["name"] for r in only_curated) == sorted(
        ["TUM International Buddy Desk", "Stadtbibliothek Senior Helpdesk"]
    )
