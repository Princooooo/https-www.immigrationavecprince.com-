---
name: 24h reminder email scheduler
description: How appointment reminder emails are scheduled and de-duplicated.
---

# In-process hourly sweep, send-once via atomic claim

Reminders for orientation calls (the only scheduled service, id 1) are sent by an in-process scheduler in the API server (hourly `setInterval`, runs once on boot, `unref`'d so it can't keep the process alive). It finds appointments dated tomorrow (Senegal/GMT calendar, `YYYY-MM-DD`), not cancelled, confirmed-or-paid, with `reminderSentAt` NULL.

Send-once is guaranteed by an **atomic claim** on `reminderSentAt`: the send flips NULL→now() in a single conditional UPDATE and only proceeds if it claimed the row. On send failure the claim is rolled back to NULL so a later sweep retries. Same pattern as the confirmation email's `confirmation_email_sent_at` claim.

**Why:** no external cron/queue infra here; an in-process timer + DB-level idempotency is enough for low volume and is safe against repeated/concurrent sweeps and restarts.

**How to apply:** dates are stored GMT, so compare against GMT "tomorrow" — do not use local server time. If you add more scheduled service types, broaden the sweep filter beyond id 1 but keep the atomic-claim send.
