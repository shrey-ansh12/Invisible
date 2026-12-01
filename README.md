# INVISIBLE Backend

INVISIBLE is a privacy-first community connection platform built with FastAPI, SQLAlchemy, and PostgreSQL.

## Core Principles

- Privacy-first defaults (check-ins default to private, optional consents default to off)
- Voluntary participation with explicit, revocable consent & audit history
- No user labelling, loneliness scoring, or AI/LLM profiling
- K-anonymous aggregated community intelligence with small-group suppression

## Tech Stack

- Python 3.11
- FastAPI
- PostgreSQL + SQLAlchemy ORM + Alembic
- Pydantic v2
- JWT (`PyJWT`) + Argon2 (`pwdlib`)
- Pytest + HTTPX

## Project Structure

```text
invisible/
├── backend/
│   ├── alembic/              # Alembic migration environment & versions
│   ├── alembic.ini           # Alembic configuration
│   ├── core/
│   │   ├── config.py         # Validated environment & policy settings
│   │   ├── rate_limit.py     # Sliding-window rate limiter
│   │   └── security.py       # Argon2 hashing & JWT creation
│   ├── models/               # SQLAlchemy ORM models
│   ├── routers/              # FastAPI API routers
│   ├── schemas/              # Pydantic request/response schemas
│   ├── services/             # Matching, intelligence, and impact services
│   ├── tests/                # Pytest regression suite
│   ├── database.py           # SQLAlchemy engine & session setup
│   ├── dependencies.py       # DB & JWT auth dependencies
│   ├── main.py               # FastAPI app, CORS, security headers, error handling
│   ├── pytest.ini            # Pytest configuration
│   ├── requirements.txt      # Pinned Python dependencies
│   └── .env.example          # Safe environment variable template
├── .gitignore
└── README.md
```

## Local Development Setup

1. **Create and activate a virtual environment** (from `backend/`):
   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

2. **Create a PostgreSQL database**:
   Ensure PostgreSQL is running and create a database (e.g. `invisible`).

3. **Configure environment variables**:
   ```powershell
   Copy-Item .env.example .env
   ```
   Edit `backend/.env` with your PostgreSQL credentials, a strong random `SECRET_KEY`, and explicit `CORS_ALLOWED_ORIGINS`.

4. **Apply database migrations**:
   ```powershell
   alembic upgrade head
   ```
   Verify schema state:
   ```powershell
   alembic current
   alembic check
   ```

5. **Start the development server**:
   ```powershell
   uvicorn main:app --reload
   ```
   Swagger UI is available at `http://127.0.0.1:8000/docs` and ReDoc at `http://127.0.0.1:8000/redoc`.

## Running Tests

From `backend/`:
```powershell
pytest -v
```

Note: Automated CRUD tests run against an isolated in-memory SQLite database via `get_db` override so live PostgreSQL user records are never altered, while `/db-health` verifies live PostgreSQL connectivity (`SELECT 1`).

## API Endpoint Overview

### Health & Status
- `GET /` — API welcome status
- `GET /health` — Liveness probe
- `GET /db-health` — PostgreSQL connectivity check (sanitized `503` on failure)

### Authentication (`/auth`)
- `POST /auth/register` — Register user (rate-limited)
- `POST /auth/login` — Authenticate and receive Bearer JWT (rate-limited)
- `GET /auth/me` — Get current authenticated user

### Profile (`/profile`)
- `GET /profile/me` — Get current user's profile
- `PUT /profile/me` — Create or update profile (including optional structured `availability`)

### Voluntary Check-ins (`/checkin`)
- `POST /checkin/` — Create check-in (defaults `is_private` from user privacy preference)
- `GET /checkin/my` — List current user's own check-ins

### Support Requests (`/support-requests`)
- `POST /support-requests/` — Submit support request (defaults `is_anonymous=True`)
- `GET /support-requests/my` — List current user's own support requests

### Communities (`/communities`) & Membership (`/memberships`)
- `POST /communities/` — Create community (records `created_by`)
- `GET /communities/` — List active communities (`limit`, `offset`)
- `GET /communities/{community_id}` — Get active community by ID
- `PUT /communities/{community_id}` — Update community (creator or admin only)
- `DELETE /communities/{community_id}` — Soft-deactivate community (creator or admin only)
- `POST /communities/{community_id}/join` — Join active community (prevents duplicates)
- `DELETE /communities/{community_id}/leave` — Leave community (preserves history)
- `GET /memberships/my` — List joined communities (`?status=active|left|all`)
- `GET /communities/{community_id}/members` — List members without PII (creator or admin only)

### Resource Discovery (`/resources`)
- `POST /resources/` — Create resource (admin only)
- `GET /resources/` — Discover active resources (`city`, `category`, `limit`, `offset`)
- `GET /resources/{resource_id}` — Get active resource by ID
- `PUT /resources/{resource_id}` — Update resource (admin or creator only)
- `DELETE /resources/{resource_id}` — Soft-deactivate resource (admin or creator only)

### Privacy & Consent (`/privacy`)
- `GET /privacy/consents` — View current consents and purposes
- `PUT /privacy/consents` — Grant or withdraw optional consents
- `GET /privacy/consents/history` — View immutable consent audit log
- `GET /privacy/preferences` — View privacy preferences
- `PUT /privacy/preferences` — Update privacy preferences (syncs consents)
- `GET /privacy/export` — Export all personal data as structured JSON
- `GET /privacy/deletion-policy` — Inspect deletion/anonymization/retention policy
- `DELETE /privacy/account` — Transactional account deletion/anonymization & access revocation

### Smart Matching (`/matching`)
- `GET /matching/communities` — Explainable rule-based active community recommendations (consent-gated)

### Community Intelligence (`/intelligence`)
- `GET /intelligence/connection-gaps` — K-anonymous aggregated `(city, category)` demand bands
- `GET /intelligence/opportunity-radar` — Underserved `(city, category)` community suggestions

### Real Connection Impact (`/impact`)
- `POST /impact/participation` — Record member attendance (creator or admin only)
- `POST /impact/participation/{participation_id}/confirm` — Participant-only confirmation
- `GET /impact/participation/my` — List own participation records
- `POST /impact/support-requests/{request_id}/fulfill` — Mark support request fulfilled with evidence
- `POST /impact/support-requests/{request_id}/confirm-fulfillment` — Owner confirmation or rejection of fulfillment
- `GET /impact/summary` — 5-stage funnel metrics (`signups`, `memberships`, `matches`, `participation`, `fulfilled_requests`)

## Deployment Guidance

- **Secrets**: Never commit `.env`. Generate a strong `SECRET_KEY` (`>= 32` random bytes) and set `DB_*` or `DATABASE_URL` via your host's secret manager.
- **CORS**: Set `CORS_ALLOWED_ORIGINS` strictly to your deployed frontend origins (comma-separated). Never use `*` in production.
- **HTTPS**: Terminate TLS at a reverse proxy (e.g., Nginx, Caddy, cloud load balancer) and run Uvicorn behind it with `--proxy-headers` only when trusted proxy IPs are configured.
- **Rate Limiting**: The built-in `InMemorySlidingWindowLimiter` is designed for local development and single-worker demos. For multi-worker or multi-instance production deployments (`uvicorn --workers N` or horizontal scaling), replace it with a shared store (e.g., Redis) or enforce rate limits at the reverse-proxy / API gateway layer.
- **Database Migrations**: Always run `alembic upgrade head` as a release step before starting application workers; do not rely on `create_tables.py` in production.
