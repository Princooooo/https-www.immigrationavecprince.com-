---
name: Production data sync for service definitions
description: How service price/name/duration changes reach the production database.
---

# Service catalogue: seeded once, then admin-owned

Services (price in FCFA, name/nameFr, duration, description/descriptionFr, category, isActive) are now **admin-editable** via the admin dashboard Services tab (CRUD over `/admin/services`). The DB is the source of truth at runtime, not code.

The API server still seeds on startup, but **insert-if-missing only** (`onConflictDoNothing` by `id`), plus a one-time FR backfill that fills `nameFr`/`descriptionFr` only where NULL. It never overwrites existing rows, so admin edits persist across deploys/restarts. An empty DB still self-heals to the canonical 8-service catalogue.

**Why this matters:** the earlier model upserted-by-id on every boot, which would clobber any admin edit on the next deploy. Once an admin editing surface existed, overwrite-on-boot became wrong. If you reintroduce upsert/overwrite in the seed, every published deploy silently reverts the consultant's price/name changes.

**How to apply:**
- To seed brand-new services into an empty DB, edit the canonical list in the API server startup seed (insert-if-missing).
- To change an existing service's price/name/duration in prod, do it through the admin UI — do NOT edit the seed expecting it to overwrite, it won't.
- Keep DB `name`/`description` in English (i18n base); FR lives in `nameFr`/`descriptionFr`, surfaced via the `localizedService(service, language)` helper which falls back to English on a missing FR value.
- Seeding **data** at startup is fine; altering **schema** at startup is forbidden (use `pnpm --filter @workspace/db run push` / migrations).
