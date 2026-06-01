---
name: Production data sync for service definitions
description: How service price/name/duration changes (which live in DB rows) reach the production database.
---

# Service definitions are DATA, and Publish only syncs schema

Services (prices, names, durations) live as rows in the `services` table, seeded once — there is no seed/migration file. The Publish flow diffs and applies **schema** only; it does NOT copy row data. So editing services in the dev DB does not change production on its own.

**Why this matters:** prices are stored in FCFA and the checkout converts FCFA→CAD. If prod still holds the old CAD-era rows while the new code is live, the site shows wrong prices AND Stripe undercharges. Dev and prod MUST agree.

**How to apply:** to push service/data changes to prod, have the user re-publish and choose the Publish UI "overwrite production data" option (replaces prod data with dev data wholesale). This is safe only when prod has no real data to lose — check `appointments` first. Do NOT write to prod directly, and do NOT add startup-time seeding/DDL to "self-heal" prod (forbidden by the database skill). If prod has real bookings, first copy them into dev so the wholesale overwrite preserves them.
