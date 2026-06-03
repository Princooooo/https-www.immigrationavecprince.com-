---
name: Custom domain base URL for Stripe returns
description: How Stripe success/cancel URLs derive their host, why it's request-based with an allowlist, and what to update when domains change.
---

# Custom domain & Stripe return URLs

Stripe `success_url`/`cancel_url` base host is derived from the **incoming request host**
(`x-forwarded-host` then `host`), NOT from `REPLIT_DOMAINS`. This keeps a client who books on
the custom domain on that same domain after checkout, instead of bouncing to the `.replit.app` URL.

**Why:** users complained the `.replit.app` address looked unprofessional; the site now also serves
on a custom domain (`www.immigrationavecprince.com`). If the base URL came from `REPLIT_DOMAINS`,
paying clients would be thrown back to the `.replit.app` host mid-flow.

**Security constraint (do not remove):** the request host is attacker-influenceable and Stripe
echoes these URLs back to the user, so the candidate host MUST be checked against an allowlist
(`REPLIT_DOMAINS` entries + a hardcoded `CUSTOM_DOMAINS` list) before use. Unvalidated host =
open-redirect. Proto is forced to `https` for allowlisted hosts (`http` only for localhost dev).

**How to apply:** the allowlist lives in `getBaseUrl`/`CUSTOM_DOMAINS` in
`artifacts/api-server/src/routes/checkout.ts`. If the consultant connects a new custom domain
(or changes it), add it to `CUSTOM_DOMAINS` or it will silently fall back to the `.replit.app`
host. The Replit reverse proxy preserves the original public Host as the `host` header
(no `x-forwarded-host` in dev) — verified empirically.

**Deploy note:** the custom domain works as soon as DNS propagates, but this redirect behavior
only reaches production after a **republish**.
