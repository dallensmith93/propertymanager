# Autonomous Maintenance Coordinator (Howard)

Vertical AI workflow platform for property managers. **Howard** is the named AI maintenance coordinator: he guides tenant intake, extracts structured fields, proposes follow-up questions, scores urgency (rule-based + optional OpenAI copy), explains routing recommendations, and generates staff summaries and handoff notes.

This is **not** an emergency response system, a substitute for licensed professional judgment, or a tenant safety authority. Tenants see clear guidance to call **911** and property emergency lines for gas, fire, major flooding, electrical danger, or security threats.

## What you get (MVP)

- **Tenant flow:** Multi-step intake with contact, issue description, category, optional uploads, Howard analysis, follow-up Q&A, structured review, and final submit with urgency + routing package.
- **Staff workspace:** Searchable/filterable request list, rich detail view (evidence, extraction, Howard summary, routing card, timeline, internal notes).
- **Persistence:** SQLite (`apps/api/prisma/dev.db`) via Prisma — requests, files metadata, JSON fields for extraction/routing, timeline rows, internal notes.
- **Files:** Stored under `apps/api/uploads/` with DB metadata (swap to cloud storage by replacing the upload path + serving logic).
- **AI:** Set `OPENAI_API_KEY` for richer extraction and summaries. Without it, Howard uses deterministic heuristics so the demo runs offline.

## Stack

| Area | Choice |
|------|--------|
| Web | Vite, React 19, TypeScript, React Router, TanStack Query, Tailwind, Framer Motion |
| API | Express (TypeScript), Prisma, SQLite, Multer, optional OpenAI SDK |
| Shared | `packages/shared` — Zod schemas & TypeScript types |

## Local setup

**Requirements:** Node.js 20+

```bash
cd propertymanager
npm install
npm run build -w @amc/shared
cd apps/api
copy .env.example .env   # Windows — or cp on Unix
npx prisma generate
npx prisma db push
cd ../..
npm run dev
```

- **Web:** http://localhost:5173 (proxies `/api` and `/uploads` to the API)
- **API:** http://localhost:8787

### Environment (`apps/api/.env`)

```
DATABASE_URL="file:./prisma/dev.db"
PORT=8787
OPENAI_API_KEY=   # optional
```

## Scripts (root)

| Command | Purpose |
|---------|---------|
| `npm run dev` | API + Vite together |
| `npm run build` | shared → api tsc (if configured) → web production build |
| `npm run db:push` | Apply Prisma schema to SQLite |

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for routes, data model, and real vs mocked behaviors.

## Typecheck note

If `apps/api/node_modules` appears with duplicate `@types/*`, remove `apps/api/node_modules` and run `npm install` from the repo root. Root `package.json` includes `overrides` to align Express type packages.

## Product narrative

Howard reduces repetitive maintenance intake work, improves request quality before it hits your team, accelerates routing *preparation*, and keeps communication artifacts (timeline, mock notifications, handoff notes) in one place. Final dispatch, vendor choice, and emergency handling remain with property staff.
