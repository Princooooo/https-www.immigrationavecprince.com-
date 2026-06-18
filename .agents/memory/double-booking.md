---
name: Double-booking prevention
description: How orientation-call slots are kept from being booked twice.
---

# App-level conflict check + public availability endpoint

Only the orientation call (service id 1) has a date+timeSlot, so it's the only thing that can collide. Two layers:

1. **Server guard:** POST /appointments rejects with **409** if a non-cancelled appointment already holds the same `date`+`timeSlot`.
2. **Public availability:** GET `/appointments/availability?date=YYYY-MM-DD` returns `{ date, takenSlots[] }` (no PII). The booking UI fetches this for the chosen date and disables/strikes-through taken slots. Route is registered BEFORE `/:id` so "availability" isn't parsed as an id.

**Why:** this is an app-level check only — there is **no DB unique index** on (date,timeSlot). A TOCTOU race could in theory let two simultaneous bookings both pass the check. Accepted for this low-volume consultancy; the UI hiding taken slots makes it rare, and the admin sees all bookings.

**How to apply:** if volume grows or races become real, add a partial unique index on (date, timeSlot) where status != 'cancelled' and handle the constraint violation as 409. Keep the availability endpoint PII-free.
