# INVISIBLE — One World. No One Invisible.

**INVISIBLE** is a privacy-first community inclusion platform built with **Next.js, Tailwind CSS, Three.js, Framer Motion, FastAPI, SQLAlchemy, and PostgreSQL**. It helps international students, senior citizens, remote workers, and underrepresented neighbors discover trusted local communities through voluntary private check-ins, explainable matching, and **K-anonymous Community Inclusion Maps**—without surveillance, behavioral profiling, or loneliness scoring.

---

## Core Principles

- **Privacy-first defaults**: Voluntary check-ins default to private, support requests default to anonymous (`is_anonymous=True`), and optional matching/insights consents default to **off**.
- **Explicit, revocable consent**: Granular consent switches backed by an immutable audit history, full JSON personal data export, and transactional account deletion/anonymization.
- **No profiling or scoring**: Zero user labelling, zero loneliness scores, and zero opaque LLM profiling—recommendations are deterministic and explainable.
- **K-anonymous community intelligence**: City and category demand bands enforce a minimum cohort threshold (`k >= 5` by default) and automatically suppress smaller cohorts to prevent re-identification.
- **Dual-verified impact**: Separates passive signups from participant-confirmed attendance and owner-verified support fulfillment.

---

## Platform Modules & Architecture

| Module | Purpose |
| :--- | :--- |
| **Community Inclusion Map & Radar** | Interactive **Google Maps / Leaflet** map plotting city-level K-anonymous connection gaps (`unmet_gap`), joined communities, and **Opportunity Radar** suggestions with one-click community launch. |
| **Voluntary Check-in & Support** | Private-by-default check-in journal (`mood`, `interests`, `connection_need`) and anonymous support request workflow with owner fulfillment confirmation/rejection. |
| **Explainable Smart Matching** | Consent-gated `0–100` deterministic scoring computed from stated interests, city, and structured weekly availability (`days` + `time_slots`), displaying exact `match_reasons`. |
| **Communities & Support Hub** | Searchable active communities (create, join, leave with preserved history) and local accessible support resources filtered by city and category. |
| **Real Connection Impact Tracker** | 5-stage funnel (`Signups` → `Memberships` → `Matches` → `Confirmed Participation` → `Fulfilled Requests`) plus a participant attendance confirmation queue. |
| **Privacy & Consent Vault** | Live consent toggles (`essential_account`, `interest_matching`, `aggregated_insights`), immutable consent audit timeline, JSON data export, and safe account deletion (`DELETE MY ACCOUNT`). |

### Frontend Highlights
- **3D WebGL Scenes (`Three.js`)**: Scroll-reactive Morphing Geodesic Globe (`Sphere → Constellation → Sphere`) with drag inertia and raycasted city hub hover on the landing page, transitioning into a calm **Sanctuary Constellation Drift** backdrop inside the workspace over an architectural SVG + 3D accent grid.
- **Collapsible Side Dashboard**: Dual-perspective mode (**Individual** ↔ **Organizer**) with a collapsible left sidebar rail and responsive mobile drawer.
- **Accessibility & Internationalization**: Multi-language switcher (**EN / DE / HI / ES**), Dark Sanctuary / High-Contrast Light theme toggle, `A+` Comfort Read typography scale, keyboard focus rings, skip-to-content link, and `prefers-reduced-motion` support.
- **Interactive Sandbox + Live API**: Explore every module immediately in an interactive client sandbox or sign in / register against the live FastAPI + PostgreSQL backend.

---

## Tech Stack

### Frontend (`frontend/`)
- **Framework**: Next.js 16.5 (App Router, Turbopack), React 19, TypeScript
- **Styling & Typography**: Tailwind CSS v4, Geist & Geist Mono
- **Motion & 3D**: Framer Motion, Three.js (`three`)
- **Maps & Icons**: Google Maps JavaScript API + Leaflet fallback (`leaflet`), Phosphor Icons (`@phosphor-icons/react`)

### Backend (`backend/`)
- **Framework**: Python 3.11, FastAPI, Pydantic v2
- **Database & Migrations**: PostgreSQL, SQLAlchemy ORM, Alembic
- **Security**: PyJWT bearer tokens, Argon2 password hashing (`pwdlib`), sliding-window rate limiter, security response headers
- **Testing**: Pytest + HTTPX

---

## Project Structure

```text
invisible/
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── globals.css           # Design tokens, typography scale, Leaflet overrides
│   │   │   ├── icon.svg              # Branded SVG favicon
│   │   │   ├── layout.tsx            # Root layout, Geist fonts, metadata, skip link
│   │   │   ├── not-found.tsx         # Branded 404 page
│   │   │   └── page.tsx              # Root entry (Landing <-> Workspace + 3D backdrop)
│   │   ├── components/
│   │   │   ├── landing/              # HeroLanding, word-by-word TaglineReveal, FAQ, Auth modal
│   │   │   ├── layout/               # Floating Navbar + mobile menu drawer
│   │   │   ├── providers/            # AppProvider global state, theme, locale, auth
│   │   │   ├── three/                # ConstellationBackdrop (Three.js 3D scenes + accent grid)
│   │   │   ├── ui/                   # TypewriterText, ToastStack
│   │   │   └── workspace/            # Collapsible WorkspaceShell + all 7 module views & maps
│   │   └── lib/
│   │       ├── api.ts                # FastAPI client + Interactive Sandbox mode
│   │       ├── city-coords.ts        # City-scale coordinate lookup & Nominatim geocoder
│   │       ├── demo-data.ts          # Stateful hackathon demo dataset & matching simulator
│   │       ├── i18n.ts               # EN / DE / HI / ES localization dictionaries
│   │       └── types.ts              # TypeScript interfaces matching Pydantic schemas
│   ├── next.config.ts
│   └── package.json
├── backend/
│   ├── alembic/                      # Alembic migration environment & versions
│   ├── alembic.ini                   # Alembic configuration
│   ├── core/
│   │   ├── config.py                 # Validated environment & policy settings
│   │   ├── rate_limit.py             # Sliding-window rate limiter
│   │   └── security.py               # Argon2 hashing & JWT creation
│   ├── models/                       # SQLAlchemy ORM models
│   ├── routers/                      # 11 FastAPI API routers
│   ├── schemas/                      # Pydantic v2 request/response schemas
│   ├── services/                     # Matching, intelligence, and impact services
│   ├── tests/                        # Pytest regression suite
│   ├── database.py                   # SQLAlchemy engine & session setup
│   ├── dependencies.py               # DB & JWT auth dependencies
│   ├── main.py                       # FastAPI app, CORS, security headers, error handling
│   ├── pytest.ini                    # Pytest configuration
│   └── requirements.txt              # Pinned Python dependencies
├── .gitignore
└── README.md
```

---

## Local Development Setup

### 1. Frontend Setup (`frontend/`)

1. **Install dependencies** (from `frontend/`):
   ```powershell
   cd frontend
   npm install
   ```

2. **Configure environment variables**:
   Create `frontend/.env.local` (never commit secrets; `.env*` is gitignored):
   ```env
   NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000

   # Map provider: google | carto | maptiler | geoapify | stadia | mapbox | custom
   # Automatically falls back to free CARTO + OpenStreetMap tiles if no key is set.
   NEXT_PUBLIC_MAP_PROVIDER=carto
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
   NEXT_PUBLIC_LEAFLET_API_KEY=
   NEXT_PUBLIC_LEAFLET_TILE_URL=
   ```
   - **Google Maps**: Set `NEXT_PUBLIC_MAP_PROVIDER=google` and add a **Maps JavaScript API** key in `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.
   - **Leaflet with custom tiles**: Set `NEXT_PUBLIC_MAP_PROVIDER` (`geoapify`, `maptiler`, `stadia`, `mapbox`, or `custom`) and `NEXT_PUBLIC_LEAFLET_API_KEY`, or leave keys blank to use free CARTO tiles.

3. **Start the frontend development server**:
   ```powershell
   npm run dev
   ```
   Open `http://localhost:3000`. You can click **Open interactive workspace** immediately in sandbox mode or click **Sign in** to connect to the live FastAPI backend.

4. **Production build check**:
   ```powershell
   npm run build
   ```

---

### 2. Backend Setup (`backend/`)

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
   Create `backend/.env` with your PostgreSQL connection (`DATABASE_URL` or `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_NAME`, `DB_PORT`), a strong random `SECRET_KEY`, and `CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000`.

4. **Apply database migrations**:
   ```powershell
   alembic upgrade head
   alembic current
   alembic check
   ```

5. **Start the FastAPI server**:
   ```powershell
   uvicorn main:app --reload
   ```
   Swagger UI is available at `http://127.0.0.1:8000/docs` and ReDoc at `http://127.0.0.1:8000/redoc`.

6. **Run backend tests** (from `backend/`):
   ```powershell
   pytest -v
   ```
   Note: Automated CRUD tests run against an isolated in-memory SQLite database via `get_db` override so live PostgreSQL user records are never altered, while `/db-health` verifies live PostgreSQL connectivity (`SELECT 1`).

---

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

---

## Deployment Guidance

- **Secrets**: Never commit `.env` or `.env.local`. Generate a strong `SECRET_KEY` (`>= 32` random bytes) and configure database/map keys via your host's secret manager.
- **CORS**: Set `CORS_ALLOWED_ORIGINS` strictly to your deployed frontend origins (comma-separated). Never use `*` in production.
- **HTTPS**: Terminate TLS at a reverse proxy (e.g., Nginx, Caddy, cloud load balancer) and run Uvicorn behind it with `--proxy-headers` only when trusted proxy IPs are configured.
- **Rate Limiting**: The built-in `InMemorySlidingWindowLimiter` is designed for local development and single-worker demos. For multi-worker or multi-instance production deployments, replace it with a shared store (e.g., Redis) or enforce rate limits at the reverse-proxy / API gateway layer.
- **Database Migrations**: Always run `alembic upgrade head` as a release step before starting application workers; do not rely on `create_tables.py` in production.
