---
name: Client email confirmations
description: How booking confirmation emails + PDF are sent, why Yahoo SMTP, and the send-once dedupe rule.
---

# Client confirmation emails

The app sends client emails from the consultant's **Yahoo** mailbox. Yahoo has no
Replit integration/connector, so it uses **SMTP** (`smtp.mail.yahoo.com:465`,
secure) via `nodemailer` with secrets `YAHOO_EMAIL` + `YAHOO_APP_PASSWORD`.

**Why SMTP, not Resend/SendGrid:** those services cannot send *from* a `@yahoo.com`
address (no domain control → SPF/DKIM fail → spam/rejected). To genuinely send as
the user's Yahoo address you must go through Yahoo's own SMTP.

**Yahoo app password:** the normal Yahoo password does NOT work for SMTP. The user
must enable 2-step verification and generate an *app password* (16 chars) in Yahoo
account security; that is what goes in `YAHOO_APP_PASSWORD`.

**Auth-failure gotcha:** a wrong/mistyped app password yields nodemailer EAUTH
`535 5.7.0 (#AUTH005) Too many bad auth attempts.` Yahoo then *throttles* further
logins for a while, so do NOT retry in a loop — each failed send compounds the
block. Fix the credential (regenerate app password, strip spaces, confirm
YAHOO_EMAIL matches the account, 2-step ON), wait ~15-30 min, then retry once.
Agent bash/code_execution tools do NOT receive secret values (always read false),
so SMTP can only be verified by triggering a real send and reading server logs.

**esbuild:** `nodemailer` is in `build.mjs` `external` (loaded from node_modules at
runtime). `pdf-lib` (used for the PDF) is bundled — chosen over pdfkit because
pdfkit needs external .afm font files that don't bundle cleanly.

## Triggers
- POST /appointments → "booking received" ack email, **paid services only**
  (servicePrice>0); free orientation is skipped here.
- checkout free-orientation branch (price 0 → confirmed) → confirmation + PDF.
- PATCH /appointments/:id → confirmation + PDF on first transition into
  paymentStatus=paid OR status=confirmed (covers Wave manual-paid and Stripe).

## Send-once rule
Confirmation email is gated by an **atomic claim** on
`appointments.confirmation_email_sent_at` (set NULL→now() WHERE still NULL,
RETURNING). Only the claiming request sends; on SMTP failure the claim is rolled
back to NULL so a later trigger retries.
**Why:** without it the free-checkout path resends a PDF on every retry, and
concurrent admin PATCHes double-send. **How to apply:** any new confirmation
trigger must reuse `sendConfirmationEmail` (which owns the claim), never call the
inner sender directly. Booking-received ack is not deduped (each POST is a new row).
