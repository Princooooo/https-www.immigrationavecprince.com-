---
name: Appointment route auth boundary
description: Which appointment API routes require admin auth and which must stay public, and why.
---

# Appointment route auth boundary

Admin-only appointment routes require `requireAdminAuth` (shared middleware in `api-server/src/middlewares/admin-auth.ts`): `GET /appointments` (list), `PATCH /appointments/:id`, `DELETE /appointments/:id`.

**Must stay public** (do NOT add auth): `POST /appointments` (clients book without logging in) and `GET /appointments/:id` (the post-booking success page reads the just-created appointment by id; the client has no admin token at that point).

**Why this is safe:** the admin dashboard registers `setAuthTokenGetter(() => token)` from the generated client (`@workspace/api-client-react` custom-fetch), so every admin API call already carries `Authorization: Bearer <token>`. The backend just needed to start verifying it on the admin routes.

**Auth disabled fallback:** `requireAdminAuth` is a no-op when `ADMIN_PASSWORD` is unset, so local dev without secrets keeps working.

**Known residual:** `GET /appointments/:id` is public and id is a sequential integer, so it's an IDOR exposing one appointment's PII to anyone who guesses the id. Left as-is because the success-page flow depends on it; tightening would need a per-appointment secret/token in the redirect.
