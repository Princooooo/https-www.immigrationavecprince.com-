---
name: Wave payment flow
description: How the Wave (Senegal mobile money) payment option works and why it is manual.
---

# Wave payment option

Clients can pay paid services via Wave (Senegal mobile money) instead of Stripe card checkout.

**The Wave merchant link is a fixed URL** (`WAVE_PAYMENT_URL` in `booking-app/src/lib/payment.ts`). It does NOT auto-fill the amount and does NOT carry the appointmentId. So the flow is necessarily manual:

1. Client picks Wave at booking step 3 (selector only shown when service price > 0).
2. Appointment is created with `paymentMethod="wave"` and `paymentStatus="wave_pending"` (set server-side in the appointments POST handler, not trusted from client status).
3. Client is redirected to `/book/success?appointmentId=...`. The success page derives the Wave UI from the fetched `appointment.paymentMethod`/`paymentStatus` — it shows the exact FCFA amount and a "Pay with Wave" button opening the fixed link in a new tab.
4. Prince confirms receipt manually in the admin dashboard via a "mark paid" action that PATCHes `paymentStatus="paid"`. Admin payment badge keys off `paymentStatus` (wave_pending / paid / unpaid), NOT off `status`.

**Why manual:** the merchant link can't be parameterized, so there is no automatic payment confirmation/webhook for Wave. Don't try to wire a Wave webhook or pass amount/appointmentId in the link — it isn't supported by that link type.

**Currency:** Wave is paid in FCFA (the canonical stored currency). Only the Stripe path converts to CAD. The "payment in CAD" notice must be shown only when `paymentMethod==="stripe"`.
