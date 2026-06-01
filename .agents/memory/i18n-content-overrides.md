---
name: i18n content overrides for DB-sourced lists
description: How services, FAQs, and testimonials get bilingual EN/FR content despite being stored in one language in the DB
---

# Bilingual override layer for DB-sourced content (booking-app)

Services, FAQs, and testimonials are stored in Postgres but rendered bilingually via a
frontend override map in `artifacts/booking-app/src/i18n/translations.ts`
(`servicesData`, `faqsData`, `testimonialsData`), each keyed `{ en: {<id>: {...}}, fr: {<id>: {...}} }`.
Components look up `data[language][row.id]` and fall back to the raw DB column
(`override?.field ?? row.field`).

**Rule:** the DB base content for these tables must be stored in **English**, not French.

**Why:** the override is keyed by DB serial id with a typed `as Record<number, ...>` cast that
hides missing keys. On any lookup miss (reseed, id drift, new row without a translation entry),
the UI falls back to the DB column. If the DB held French, an English visitor would see French.
Storing English in the DB makes the fallback always the safe default for the bilingual site.

**How to apply:** when adding/editing a service, FAQ, or testimonial, write English into the DB row
AND add both `en` and `fr` entries (same id) to the corresponding *Data map. Country names also
localize (e.g. "Senegal" EN / "Sénégal" FR) — keep them in the override, English in the DB.
