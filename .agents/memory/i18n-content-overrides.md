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

## Default UI language is French + hardcoded-English gotcha

The site's default UI language is **French** (`LanguageProvider` uses `stored ?? "fr"`), with an
EN/FR toggle top-right; prior localStorage choice still wins.

**Gotcha:** static UI strings live in the `translations` object (`en`/`fr`), but English kept leaking
in FR mode from **hardcoded JSX literals** that bypassed `t` — e.g. `"mins"`, the word `"at"`, and
`date-fns format(...)` without a locale (English month names). When adding user-facing text: route it
through a `t.*` key (add to BOTH `en` and `fr` — `Translations = typeof translations.en` only catches
missing FR keys, not hardcoded literals) and format dates with `{ locale: language === 'fr' ? fr : enUS }`.
Do a FR-mode sweep (`rg "\bmins\b|MMMM"` etc.) after i18n edits.
