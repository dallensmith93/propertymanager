# Autonomous Maintenance Coordinator — Architecture (MVP)

## Product

Vertical AI workflow for property managers. **Howard** is the named AI maintenance coordinator: guides intake, extracts structure, suggests follow-ups, surfaces urgency, explains routing—not a safety authority or emergency system.

## MVP scope (in)

- Tenant: natural-language issue, category, unit/location, file uploads (stored as metadata + local disk path for demo), guided steps, Howard copy, emergency disclaimers.
- Howard: extraction (OpenAI when `OPENAI_API_KEY` set; deterministic fallback otherwise), follow-up questions, staff summaries, routing narrative.
- Review: tenant confirms/edits extracted fields before submit.
- Engine: modular urgency + routing rules + risk flags; Howard explains in plain language.
- Staff: list/filter/search, detail view, statuses, timeline, notes, handoff summaries (mock notifications OK).

## Out of scope (MVP)

- Real SMS/email delivery (mocked queue UI + timeline events).
- Cloud object storage (local `uploads/` + DB metadata; swap later).
- Multi-tenant auth / SSO (optional simple role switcher for demo).

## Roles

| Role | Access |
|------|--------|
| Tenant | `/`, `/tenant/*` intake and confirmation |
| Internal reviewer | `/staff`, `/staff/requests/:id` |

## User journeys

1. **Tenant:** Landing → Start request → Describe issue → Category + location → Uploads → Analyze (Howard) → Answer follow-ups → Review structured data → Submit → Confirmation + timeline preview.
2. **Staff:** Dashboard → Filter/search → Open request → Read Howard summary, extraction, urgency/routing, files, timeline → Change status → Add internal note → See mock notifications.

## Request lifecycle (status enum)

`NEW` → `SUBMITTED` → `UNDER_REVIEW` → `AWAITING_TENANT_INFO` → `ASSIGNED` → `SCHEDULED` → `IN_PROGRESS` → `COMPLETED` | `ESCALATED` | `CLOSED`

## Stack

| Layer | Choice |
|-------|--------|
| Frontend | Vite, React 18, TypeScript, React Router, TanStack Query |
| UI | Tailwind CSS, `clsx`, `framer-motion`, custom dark theme tokens |
| Backend | Node 20+, Express, TypeScript |
| DB | SQLite + Prisma (file `dev.db` locally) |
| AI | `openai` SDK optional; fallback heuristics |

## Monorepo layout

```
propertymanager/
  package.json              # npm workspaces
  ARCHITECTURE.md
  README.md                 # Phase 10
  packages/shared/          # Shared types & Zod schemas (re-exported to api/web)
  apps/web/                 # Vite React app
  apps/api/                 # Express API + Prisma + Howard/routing services
```

## Web routes

| Path | Purpose |
|------|---------|
| `/` | Landing + Howard intro |
| `/tenant` | Intake wizard |
| `/tenant/confirm/:requestId` | Review extraction + submit |
| `/staff` | Dashboard |
| `/staff/requests/:id` | Detail |

## API surface (REST)

- `POST /api/requests` — create draft
- `PATCH /api/requests/:id` — update intake fields
- `POST /api/requests/:id/files` — multipart upload → disk + metadata
- `POST /api/requests/:id/analyze` — Howard extraction + follow-ups
- `PATCH /api/requests/:id/extraction` — tenant confirms/edits structured fields
- `POST /api/requests/:id/follow-up-answers` — save answers
- `POST /api/requests/:id/finalize` — urgency + routing + status `SUBMITTED`
- `GET /api/requests` — list (query: status, q)
- `GET /api/requests/:id` — detail
- `PATCH /api/requests/:id/status` — staff status
- `POST /api/requests/:id/notes` — internal note + timeline
- `GET /api/requests/:id/timeline` — events (subset of detail)

## Major components (web)

- `Layout`, `HowardPanel` (avatar + message bubble), `StepIndicator`, `EmergencyBanner`
- Tenant: `IntakeWizard`, steps (Describe, Category, Location, Files, Analyze, FollowUp, Review)
- Staff: `RequestTable`, `RequestDetail`, `StatusBadge`, `Timeline`

## Real vs mocked

| Feature | MVP |
|---------|-----|
| Persistence | Real (Prisma + SQLite) |
| File bytes | Real local folder `apps/api/uploads/` |
| OpenAI | Real if key; else heuristic Howard |
| Email/SMS | Mocked (timeline + UI toasts) |

## Trust & emergencies

Copy and `EmergencyBanner` for gas, fire, flood, electrical danger, security: direct users to 911 / property emergency line; Howard never replaces that judgment.
