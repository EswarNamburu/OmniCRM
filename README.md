# Orbit — AI-powered mini CRM

Orbit is a compact CRM for sales executives. It combines customer and conversation
management with an AI sales copilot in a responsive React interface.

## Quick start

Requirements: Docker with Docker Compose.

```bash
cp .env.example .env        # optional; add an OpenAI API key for live AI
docker-compose up --build
```

Open **http://localhost:3000**. The login is intentionally a dummy login: enter any
valid email and any non-empty password. API documentation is available through the
backend container at `http://localhost:8000/docs` only if port 8000 is exposed
manually; the UI reaches it through the nginx `/api` proxy.

To stop the app, press Ctrl+C. `docker-compose down` stops the containers while
keeping the `crm_data` volume. `docker-compose down -v` also removes CRM data.

### Local development

Backend:

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

Frontend (in a second terminal):

```bash
cd frontend
npm install
$env:VITE_API_URL="http://localhost:8000"  # PowerShell
npm run dev
```

For macOS/Linux use `VITE_API_URL=http://localhost:8000 npm run dev`.

## Features

- Dummy session login stored locally in the browser
- Customer create, browse, search, filter, view, edit, and delete
- Pipeline stages, ownership, potential value, and follow-up scheduling
- Customer notes with author and timestamps
- Persisted relationship timeline for customer, note, edit, and AI activity
- AI-generated follow-up email
- AI summary of customer notes
- AI next-best-action recommendation
- AI meeting summary, with an optional pasted transcript
- Copy-ready AI results and graceful empty/loading/error states
- Responsive desktop, tablet, and mobile UI
- Interactive OpenAPI documentation and API validation

## API

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/customers` | Create a customer |
| `GET` | `/customers` | List/search/filter/paginate customers |
| `GET` | `/customer/{id}` | Get one customer |
| `PUT` | `/customer/{id}` | Update a customer |
| `DELETE` | `/customer/{id}` | Delete a customer |
| `POST` | `/notes` | Add a customer note |
| `GET` | `/notes/{customer_id}` | List customer notes |
| `GET` | `/timeline/{customer_id}` | List customer activity |
| `POST` | `/ai/{feature}/{customer_id}` | Run an AI workflow |
| `GET` | `/health` | Container health check |

`GET /customers` supports `search`, `status`, `page`, and `page_size` query
parameters. Supported AI feature names are `follow-up-email`, `summarize-notes`,
`next-best-action`, and `meeting-summary`.

## Architecture

```text
Browser
  │
  ▼
React + Vite static application
  │  /api (same-origin reverse proxy)
  ▼
nginx ───────────────► FastAPI
                         ├── Pydantic request/response validation
                         ├── SQLAlchemy data access
                         ├── OpenAI-compatible chat completions client
                         └── SQLite persistent Docker volume
```

The frontend is compiled to static assets in a multi-stage Docker build and served
by nginx. nginx also proxies `/api` calls to FastAPI, avoiding browser CORS and
service-hostname concerns in production. FastAPI owns validation and business
rules. SQLAlchemy keeps the storage layer portable: SQLite is the zero-setup
default, while the included PostgreSQL driver permits switching by changing
`DATABASE_URL`.

The AI adapter speaks the OpenAI-compatible `/chat/completions` protocol. Set
`OPENAI_BASE_URL`, `OPENAI_MODEL`, and `OPENAI_API_KEY` to use OpenAI or another
compatible provider. If no key is present, Orbit explicitly reports
`demo-fallback` and returns deterministic, customer-aware sample output so the
full workflow remains demonstrable.

## AI prompts used

Every AI request starts with this shared system rule:

> You are a concise sales copilot inside a CRM. Use only the supplied customer
> context. Never invent commitments, prices, or facts. Produce actionable,
> professional plain text. If context is insufficient, say what is missing.

Feature instructions:

- **Follow-up email:** Write a personalized email with a short subject, warm
  opening, useful recap, one clear next step, and professional sign-off.
- **Summarize notes:** Summarize in at most five bullets, separating facts, needs,
  objections, and commitments, ending with a risk or unknown.
- **Next best action:** Recommend one action, why it matters, when to do it, and a
  short usable talk track.
- **Meeting summary:** Return outcome, needs, decisions, open questions, and action
  items with owners; prefer an explicitly supplied transcript.

The model receives only the selected customer's core fields, notes, optional
transcript, and optional user instruction. Temperature is `0.3` for consistency.

## Tests

Backend unit/API tests use FastAPI's in-process test client and a fresh SQLite
database for every test:

```bash
cd backend
pytest -q
```

The suite covers customer CRUD, search, duplicate-email conflicts, note creation,
timeline events, missing/unknown resources, and the no-key AI fallback.

## Tradeoffs

- **SQLite over PostgreSQL by default:** makes evaluation one command and requires
  no database administration. SQLAlchemy and the PostgreSQL driver preserve an
  easy migration path for multi-user production traffic.
- **OpenAI-compatible HTTP call over a provider SDK:** keeps dependencies small
  and lets alternative compatible LLM providers plug in through environment
  variables.
- **Dummy auth:** meets the requested login experience without suggesting it is
  secure. Real deployments need an identity provider, server-issued sessions,
  authorization, and tenant isolation.
- **Synchronous database access:** is simple and appropriate at mini-CRM scale.
  Async database access and connection pooling would help under heavy concurrency.
- **Auto-created schema:** avoids a migration bootstrap step. Production changes
  should be managed with Alembic migrations.

## Known limitations

- Login is client-side demonstration state, not authentication.
- Customer delete is permanent and cascades to notes/activity; there is no recycle
  bin or audit archive.
- AI output is not streamed, and provider calls have a 45-second timeout.
- AI results are copied or regenerated but not saved as editable artifacts.
- Timeline records actions made through this API, not email/calendar events.
- Currency is stored as display text to remain locale-neutral; financial reporting
  should use decimal amount plus ISO currency fields.
- There are no frontend component tests yet; backend behavior is unit/API tested.
- SQLite supports a single-node deployment. Use PostgreSQL plus migrations for
  horizontally scaled production.

## Modification details / enhancements beyond the brief

The brief's core endpoints and pages are implemented, with these additions:

1. Added customer search, stage filtering, pagination, deal owner, potential value,
   role, and next-follow-up fields.
2. Added a persisted activity model and timeline endpoint. Create, edit, note, and
   AI events automatically appear in the customer timeline.
3. Added duplicate-email conflict handling, structured validation, health checks,
   cascade cleanup, and human-readable API errors.
4. Added an OpenAI-compatible configuration rather than locking the project to one
   vendor, plus a labeled offline demo mode for reviewers without API credentials.
5. Added custom AI instructions, optional meeting transcript input, provider/model
   attribution, and copy-to-clipboard output.
6. Added responsive layouts, empty/loading/error states, pipeline metrics, and a
   polished CRM design system.
7. Added persistent Docker storage, backend health-gated startup, nginx API proxy,
   and configurable host port.

## Security note

Never commit `.env` or API keys. The provided `.gitignore` excludes `.env`; Compose
passes secrets at runtime. Before production, restrict CORS, add authentication and
rate limits, redact sensitive note data before LLM calls, and store secrets in a
managed secret service.
