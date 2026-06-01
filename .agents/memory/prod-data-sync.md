---
name: Production data sync for service definitions
description: How service price/name/duration changes reach the production database.
---

# Service catalogue is code-owned and seeded on startup

Services (price in FCFA, name, duration, description, category) are developer-owned data with no admin editing surface, so **code is the source of truth**. The canonical list lives in the API server's startup seed and is upserted by `id` every time the server boots.

**Why this matters:** Publish only syncs the DB **schema**, never row data. Editing services in the dev DB does NOT change production on its own, and relying on the Publish UI "overwrite data" checkbox is error-prone (a non-technical user missed it, leaving the live site on old CAD-era prices while the new FCFA code undercharged via Stripe). The startup seed removes that dependency: production self-corrects on the next deploy because the production server runs the seed against its own DB on boot.

**How to apply:** to change a service price/name/duration, edit the canonical list in the API server's startup seed, then restart dev to verify and re-publish. Keep DB `name`/`description` in English (i18n base; FR comes from id-keyed overrides). The seed is idempotent (upsert by id) and seed failure is fatal on boot — a deploy must not serve stale pricing. Do NOT add startup-time DDL/schema changes (forbidden by the database skill); seeding **data** is fine, altering **schema** is not.
