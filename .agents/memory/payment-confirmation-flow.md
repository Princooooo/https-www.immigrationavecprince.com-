---
name: Payment confirmation & admin notification flow
description: How card (Stripe) vs Wave bookings get confirmed and when the consultant is notified — there is no Stripe webhook.
---

# How a booking becomes "paid" and who gets told

There is **no Stripe webhook**. Confirmation is driven two different ways depending on payment method.

- **Card (Stripe):** the booking is created `unpaid`/`pending` with NO admin notification. After payment, Stripe redirects to the success page (`book-success.tsx`), which calls `POST /checkout/confirm {appointmentId, sessionId}`. The server **retrieves the session from Stripe** and only proceeds if `session.payment_status === "paid"` AND `session.metadata.appointmentId` matches — so this public endpoint can't be used to forge a paid status. It then flips the appointment to paid+confirmed and sends the client confirmation + the consultant's "paid" alert.
- **Wave (manual mobile money):** no automatic detection exists, so the consultant IS notified at booking-creation time (`appointments.ts`, gated to `paymentMethod === "wave"`) with "demande Wave — à vérifier" wording. The consultant checks their Wave account and marks it paid in the admin dashboard (PATCH), which sends the client confirmation.

**Why:** the consultant complained about receiving a "new reservation" email before the client paid (abandoned card checkouts). Card bookings must therefore only notify on *verified* payment; Wave can't be verified automatically so it must still alert at creation.

**Invariants to preserve when editing:**
- The card admin notification must pass `{ paid: true }` to `sendAdminBookingNotification`; the Wave one passes `{ paid: false }` (default). The flag controls heading/CTA/subject wording.
- `/checkout/confirm` transitions state with a conditional update (`WHERE paymentStatus != 'paid'`) + `.returning()`; only the row that actually transitions sends the admin email. This makes it idempotent against double page-loads. Client email is separately idempotent via the `confirmationEmailSentAt` claim.

**Known reliability gap:** if a card client pays but never loads the success page (closes tab during redirect), the appointment stays unpaid and nobody is notified — it only shows in the admin dashboard. The robust fix is a Stripe webhook (`checkout.session.completed`) as source of truth, with the success page kept as a UX fast-path. Not implemented to avoid Stripe-Dashboard webhook-secret setup for a non-technical user.
