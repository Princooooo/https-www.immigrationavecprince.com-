---
name: Currency — prices stored in FCFA, charged in CAD
description: How service prices flow through display, DB, and Stripe for this booking app.
---

# Currency handling

Service prices are stored as the **canonical FCFA value** in `services.price` (DB), e.g. 50000, 100000, 150000. The orientation call is paid (no free $0 service anymore).

- **Display**: `formatFcfa(price)` in `lib/utils.ts` formats the stored value directly (no conversion) and appends " FCFA". Admin dashboard also shows FCFA.
- **Stripe**: charges in CAD. `checkout.ts` converts `cadAmount = price / FCFA_PER_CAD` (rate 440), then `unit_amount = round(cadAmount * 100)` cents. Booking summary shows a "payment processed in CAD" note (`book.paymentInCad`, EN/FR).

**Why:** the consultant (Senegalese audience) thinks in clean FCFA round numbers; the earlier approach stored CAD and multiplied ×440 for display, which could never produce exact FCFA. Storing FCFA makes displayed prices exact and pushes the only conversion to checkout.

**How to apply:** the FCFA→CAD rate (440) now lives ONLY in `checkout.ts` as `FCFA_PER_CAD`. If the rate changes, update it there. Do not reintroduce a display-side multiplier.

# Service durations

Durations are shown ONLY for the orientation call (gated on `service.id === 1`) on home, services, and book pages. Other services intentionally hide duration per client request.
