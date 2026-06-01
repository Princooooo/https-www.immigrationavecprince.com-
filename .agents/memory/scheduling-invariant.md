---
name: Booking scheduling invariant
description: Which booking services carry a date/time slot and how that rule is enforced.
---

Only the orientation call (service id 1) is scheduled at a specific date + time. All other services (document-prep packages) have no appointment slot.

**Rule:** `appointments.date` / `time_slot` are nullable and travel together (both-or-neither). For service id 1 both are required; for every other service both are forced to null.

**Why:** The consultant only meets clients live for the orientation call; the paid packages are async document work with no meeting time. Storing fake/placeholder dates polluted the admin view.

**How to apply:**
- The booking wizard (`book.tsx`) skips the date/time step unless `selectedServiceId === 1` (dynamic `flowSteps`).
- The invariant is also enforced server-side in `POST /appointments` — never rely on the UI alone.
- `Appointment.date`/`timeSlot` are nullable in the OpenAPI contract; admin and success pages must render them conditionally.
- If a new service ever needs scheduling, update the `serviceId === 1` checks in both `book.tsx` and the appointments route (consider a `requiresSchedule` flag on the service row instead of a hardcoded id).
