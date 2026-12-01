from sqlalchemy.exc import SQLAlchemyError
import main


def test_root_endpoint(client):
    res = client.get("/")
    assert res.status_code == 200
    assert res.json() == {
        "message": "Welcome to INVISIBLE Backend!",
        "status": "running",
    }


def test_health_endpoint(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "healthy"}


def test_db_health_connected(client):
    res = client.get("/db-health")
    assert res.status_code == 200
    assert res.json() == {"status": "connected", "database": "PostgreSQL"}


def test_db_health_sanitizes_errors(client, monkeypatch):
    def broken_connect():
        raise SQLAlchemyError("FATAL: password authentication failed for host secret-db.internal")

    monkeypatch.setattr(main.engine, "connect", broken_connect)
    res = client.get("/db-health")
    assert res.status_code == 503
    body = res.json()
    assert body == {
        "status": "error",
        "message": "Database connection unavailable",
    }
    assert "secret-db" not in res.text
    assert "FATAL" not in res.text
