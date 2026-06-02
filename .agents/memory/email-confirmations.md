---
name: Client email confirmations
description: How booking confirmation emails + PDF are sent via Gmail connector, the send-once dedupe rule, and the abandoned Yahoo SMTP attempt.
---

# Client confirmation emails

The app sends client emails through the consultant's **Gmail** account via the
**Replit Gmail connector** (`google-mail`, OAuth — no password). Transport is the
Gmail REST API: build a raw RFC 822 message with `nodemailer`'s `MailComposer`,
base64url-encode it, and POST `{raw}` to
`/gmail/v1/users/me/messages/send` through `connectors.proxy(...)`
(`@replit/connectors-sdk`). The proxy returns a fetch-style `Response` (check
`res.ok`, call `.json()`/`.text()` yourself). From = `"<BUSINESS_NAME> <gmail>"`
(gmail address fetched once from `/gmail/v1/users/me/profile`); Reply-To is the
consultant's Yahoo so client replies land in their mailbox.

**Why Gmail, not Yahoo SMTP:** Yahoo SMTP was attempted first and abandoned — the
user's Yahoo account does not expose the "app password" option, and the normal
password fails with `535 5.7.0 (#AUTH005) Too many bad auth attempts` (which then
*throttles* further logins, so never retry SMTP auth in a loop). Gmail connector
is one-click OAuth and avoids passwords entirely. The `YAHOO_EMAIL` /
`YAHOO_APP_PASSWORD` secrets are now unused (can be deleted).

**`isEmailConfigured()`** gates on `process.env.REPLIT_CONNECTORS_HOSTNAME` (present
in both dev and prod when connectors are available). Agent bash/code_execution do
NOT receive secret values, so email can only be verified by triggering a real send
and reading server logs (look for `INFO ... "Email sent"`).

**esbuild gotcha:** `nodemailer` is in `build.mjs` `external` (loaded from
node_modules at runtime), which also externalizes its subpaths. Import MailComposer
as `nodemailer/lib/mail-composer/index.js` (the **`/index.js`** is required) — the
bare directory specifier crashes the ESM runtime with
`ERR_UNSUPPORTED_DIR_IMPORT`. `@replit/connectors-sdk` and `pdf-lib` bundle fine.

## Triggers
- POST /appointments → "booking received" ack email, **paid services only**
  (servicePrice>0); free orientation is skipped here.
- checkout free-orientation branch (price 0 → confirmed) → confirmation + PDF.
- PATCH /appointments/:id → confirmation + PDF on first transition into
  paymentStatus=paid OR status=confirmed (covers Wave manual-paid and Stripe).

## Send-once rule
Confirmation email is gated by an **atomic claim** on
`appointments.confirmation_email_sent_at` (set NULL→now() WHERE still NULL,
RETURNING). Only the claiming request sends; on send failure the claim is rolled
back to NULL so a later trigger retries.
**Why:** without it the free-checkout path resends a PDF on every retry, and
concurrent admin PATCHes double-send. **How to apply:** any new confirmation
trigger must reuse `sendConfirmationEmail` (which owns the claim), never call the
inner sender directly. Booking-received ack is not deduped (each POST is a new row).
