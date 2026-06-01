import { Router, type IRouter } from "express";
import { db, appointmentsTable, servicesTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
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
} from "@workspace/api-zod";

const router: IRouter = Router();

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

router.get("/appointments", async (req, res): Promise<void> => {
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
      paymentStatus: "unpaid",
    })
    .returning();

  const enriched = await enrichAppointment(appt);
  res.status(201).json(GetAppointmentResponse.parse(enriched));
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

router.patch("/appointments/:id", async (req, res): Promise<void> => {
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

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.paymentStatus !== undefined) updateData.paymentStatus = parsed.data.paymentStatus;
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;

  const [appt] = await db
    .update(appointmentsTable)
    .set(updateData)
    .where(eq(appointmentsTable.id, params.data.id))
    .returning();

  if (!appt) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  const enriched = await enrichAppointment(appt);
  res.json(UpdateAppointmentResponse.parse(enriched));
});

router.delete("/appointments/:id", async (req, res): Promise<void> => {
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
