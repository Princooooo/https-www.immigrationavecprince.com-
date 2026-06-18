import { Router, type IRouter } from "express";
import { db, appointmentsTable, servicesTable } from "@workspace/db";
import { eq, desc, and, ne, isNotNull } from "drizzle-orm";
import {
  ListAppointmentsResponse,
  ListAppointmentsQueryParams,
  CreateAppointmentBody,
  GetAppointmentParams,
  GetAppointmentResponse,
  UpdateAppointmentParams,
  UpdateAppointmentBody,
  UpdateAppointmentResponse,
  DeleteAppointmentParams,
  ListAvailabilityQueryParams,
  ListAvailabilityResponse,
} from "@workspace/api-zod";
import { requireAdminAuth } from "../middlewares/admin-auth";
import {
  sendBookingReceivedEmail,
  sendConfirmationEmail,
  sendAdminBookingNotification,
} from "../lib/email";

const router: IRouter = Router();

/**
 * Validates an orientation-call schedule against availability rules expressed in
 * Senegal time (GMT/UTC+0). Returns an error message string when invalid, or
 * null when the date/timeSlot pair is acceptable.
 *
 * Rules: hourly slots only ("HH:00"); weekdays (Mon-Fri) 19:00-23:00, weekends
 * (Sat-Sun) 14:00-23:00; no dates in the past (GMT calendar day).
 */
function validateOrientationSchedule(date: string, timeSlot: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return "Invalid date format";
  }
  const slotMatch = /^(\d{2}):00$/.exec(timeSlot);
  if (!slotMatch) {
    return "Invalid time slot";
  }

  const todayGmt = new Date().toISOString().slice(0, 10);
  if (date < todayGmt) {
    return "Cannot book a date in the past";
  }

  const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0=Sun ... 6=Sat
  const isWeekend = day === 0 || day === 6;
  const startHour = isWeekend ? 14 : 19;
  const hour = Number(slotMatch[1]);
  if (hour < startHour || hour > 23) {
    return isWeekend
      ? "Weekend bookings are available from 14:00 to midnight (Senegal time)"
      : "Weekday bookings are available from 19:00 to midnight (Senegal time)";
  }

  return null;
}

async function enrichAppointment(appt: typeof appointmentsTable.$inferSelect) {
  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, appt.serviceId));
  return {
    ...appt,
    createdAt: appt.createdAt.toISOString(),
    serviceName: service?.name ?? null,
    servicePrice: service ? Number(service.price) : null,
  };
}

router.get("/appointments", requireAdminAuth, async (req, res): Promise<void> => {
  const query = ListAppointmentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions = [];
  if (query.data.status) conditions.push(eq(appointmentsTable.status, query.data.status));

  const appointments = await db
    .select()
    .from(appointmentsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(appointmentsTable.createdAt));

  const enriched = await Promise.all(appointments.map(enrichAppointment));
  res.json(ListAppointmentsResponse.parse(enriched));
});

router.post("/appointments", async (req, res): Promise<void> => {
  const parsed = CreateAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Only the orientation call (service id 1) is scheduled. Enforce the
  // both-or-neither invariant server-side regardless of caller.
  const requiresSchedule = parsed.data.serviceId === 1;
  if (requiresSchedule && (!parsed.data.date || !parsed.data.timeSlot)) {
    res.status(400).json({ error: "date and timeSlot are required for the orientation call" });
    return;
  }
  const date = requiresSchedule ? parsed.data.date! : null;
  const timeSlot = requiresSchedule ? parsed.data.timeSlot! : null;

  // Availability rules are expressed in Senegal time (GMT/UTC+0): weekdays
  // (Mon-Fri) 19:00-23:00, weekends (Sat-Sun) 14:00-23:00, hourly slots only.
  // Validate authoritatively so callers can't bypass the booking UI.
  if (requiresSchedule) {
    const scheduleError = validateOrientationSchedule(date!, timeSlot!);
    if (scheduleError) {
      res.status(400).json({ error: scheduleError });
      return;
    }

    // Prevent double-booking: a date+timeSlot is taken as soon as any
    // non-cancelled appointment holds it. Checked server-side so two clients
    // racing for the same slot (or a caller bypassing the UI) can't collide.
    const clash = await db
      .select({ id: appointmentsTable.id })
      .from(appointmentsTable)
      .where(
        and(
          eq(appointmentsTable.date, date!),
          eq(appointmentsTable.timeSlot, timeSlot!),
          ne(appointmentsTable.status, "cancelled"),
        ),
      )
      .limit(1);
    if (clash.length > 0) {
      res.status(409).json({
        error: "This time slot is no longer available. Please choose another time.",
      });
      return;
    }
  }

  // Wave is a manual mobile-money flow: the client pays via the Wave link and
  // the consultant confirms receipt later, so the appointment is parked as
  // "wave_pending" instead of the Stripe "unpaid" state.
  const paymentMethod = parsed.data.paymentMethod === "wave" ? "wave" : "stripe";
  const paymentStatus = paymentMethod === "wave" ? "wave_pending" : "unpaid";

  const [appt] = await db
    .insert(appointmentsTable)
    .values({
      clientName: parsed.data.clientName,
      clientEmail: parsed.data.clientEmail,
      clientPhone: parsed.data.clientPhone,
      serviceId: parsed.data.serviceId,
      date,
      timeSlot,
      notes: parsed.data.notes ?? null,
      status: "pending",
      paymentStatus,
      paymentMethod,
    })
    .returning();

  const enriched = await enrichAppointment(appt);

  // Wave is a manual flow with no automatic payment detection, so the
  // consultant must be told at booking time to go check their Wave account and
  // confirm. Card (Stripe) bookings are intentionally NOT announced here — the
  // consultant is notified only once the payment is actually verified, from the
  // /checkout/confirm endpoint — so abandoned card checkouts never alert them.
  if (paymentMethod === "wave") {
    void sendAdminBookingNotification(enriched, { paid: false });
  }

  // Acknowledge the booking to the client by email right away (payment still
  // pending). Free orientation calls instead get a full confirmation from the
  // free-checkout path once they are marked confirmed, so they are skipped here.
  if ((enriched.servicePrice ?? 0) > 0) {
    void sendBookingReceivedEmail(enriched);
  }

  res.status(201).json(GetAppointmentResponse.parse(enriched));
});

// Public availability lookup for the booking UI: returns the slots already
// taken on a given date so the client never offers a slot that would be
// rejected. Exposes no PII — only the occupied "HH:00" strings. Registered
// before "/appointments/:id" so "availability" isn't parsed as an id.
router.get("/appointments/availability", async (req, res): Promise<void> => {
  const query = ListAvailabilityQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const rows = await db
    .select({ timeSlot: appointmentsTable.timeSlot })
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.date, query.data.date),
        ne(appointmentsTable.status, "cancelled"),
        isNotNull(appointmentsTable.timeSlot),
      ),
    );

  const takenSlots = [
    ...new Set(rows.map((r) => r.timeSlot).filter((s): s is string => Boolean(s))),
  ];

  res.json(ListAvailabilityResponse.parse({ date: query.data.date, takenSlots }));
});

router.get("/appointments/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetAppointmentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [appt] = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, params.data.id));

  if (!appt) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  const enriched = await enrichAppointment(appt);
  res.json(GetAppointmentResponse.parse(enriched));
});

router.patch("/appointments/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateAppointmentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.paymentStatus !== undefined) updateData.paymentStatus = parsed.data.paymentStatus;
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;

  const [appt] = await db
    .update(appointmentsTable)
    .set(updateData)
    .where(eq(appointmentsTable.id, params.data.id))
    .returning();

  const enriched = await enrichAppointment(appt);

  // Send the confirmation email (with PDF) only the first time the appointment
  // transitions into a paid/confirmed state, so later edits (notes, etc.) don't
  // re-send it. Covers both Wave (admin marks paid) and Stripe (admin confirms).
  const becamePaid = appt.paymentStatus === "paid" && existing.paymentStatus !== "paid";
  const becameConfirmed = appt.status === "confirmed" && existing.status !== "confirmed";
  if (becamePaid || becameConfirmed) {
    void sendConfirmationEmail(enriched);
  }

  res.json(UpdateAppointmentResponse.parse(enriched));
});

router.delete("/appointments/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteAppointmentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(appointmentsTable)
    .where(eq(appointmentsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
