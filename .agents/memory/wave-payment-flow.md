---
name: Wave payment flow
description: How the Wave (Senegal mobile money) payment option works and why it is manual.
---

# Wave payment option

Clients can pay paid services via Wave (Senegal mobile money) instead of Stripe card checkout.

**The Wave merchant link** (`WAVE_PAYMENT_URL` in `booking-app/src/lib/payment.ts`) is prefilled with the amount via `buildWaveUrl(amountFcfa)` → `?a=<int>&c=XOF` (FCFA == XOF, no conversion). It still does NOT carry the appointmentId and there is no confirmation webhook, so the flow is manual:

1. Client picks Wave at booking step 3 (selector only shown when service price > 0).
2. Appointment is created with `paymentMethod="wave"` and `paymentStatus="wave_pending"` (set server-side in the appointments POST handler, not trusted from client status).
3. Client is redirected to `/book/success?appointmentId=...`. The success page derives the Wave UI from the fetched `appointment.paymentMethod`/`paymentStatus` — it shows the exact FCFA amount and a "Pay now with Wave" button opening `buildWaveUrl(servicePrice)` in a new tab.
4. Prince confirms receipt manually in the admin dashboard via a "mark paid" action that PATCHes `paymentStatus="paid"`. Admin payment badge keys off `paymentStatus` (wave_pending / paid / unpaid), NOT off `status`.

**Why manual (not the Wave Checkout API):** the secure Wave Checkout API (locked amount + auto-confirmation) was built then reverted because the user has no valid Wave **business API key**. A real key starts with `wave_sn_prod_`/`wave_sn_test_` and is 40+ chars; the `WAVE_API_KEY` secret pasted was an 11-char email fragment ending in `@` (Wave returns 401 `no-matching-api-key`). **Before assuming the Wave API is broken, check the key's `length` and `startsWith("wave_")` — an invalid key, not the code, was the cause.** Don't re-add the Checkout API unless the user supplies a real `wave_` key; the old implementation is in git history. Wave can't enforce the exact amount in the manual flow — Prince verifies the amount before marking paid.

**Currency:** Wave is paid in FCFA (the canonical stored currency). Only the Stripe path converts to CAD. The "payment in CAD" notice must be shown only when `paymentMethod==="stripe"`.
