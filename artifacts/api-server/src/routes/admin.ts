import { Router, type IRouter, type Request, type Response } from "express";
import { db, appointmentsTable, servicesTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import {
  GetAdminStatsResponse,
  ListAdminServicesResponse,
  CreateServiceBody,
  UpdateServiceParams,
  UpdateServiceBody,
  UpdateServiceResponse,
} from "@workspace/api-zod";
import { requireAdminAuth, getExpectedAdminToken } from "../middlewares/admin-auth";

const router: IRouter = Router();

/** Shapes a DB service row for the API (numeric price -> number, dates -> ISO). */
function serializeService(s: typeof servicesTable.$inferSelect) {
  return { ...s, price: Number(s.price), createdAt: s.createdAt.toISOString() };
}

router.post("/admin/login", (req: Request, res: Response): void => {
  const { password } = req.body as { password?: string };
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    res.status(503).json({ error: "Admin password not configured. Set the ADMIN_PASSWORD secret." });
    return;
  }
  if (!password || password !== adminPassword) {
    res.status(401).json({ error: "Invalid password" });
    return;
  }
  const token = getExpectedAdminToken()!;
  res.json({ token });
});

router.get("/admin/stats", requireAdminAuth, async (_req, res): Promise<void> => {
  const allAppointments = await db
    .select()
    .from(appointmentsTable)
    .orderBy(desc(appointmentsTable.createdAt));

  const services = await db.select().from(servicesTable);
  const serviceMap = new Map(services.map(s => [s.id, { name: s.name, price: Number(s.price) }]));

  const enriched = allAppointments.map(a => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
    serviceName: serviceMap.get(a.serviceId)?.name ?? null,
    servicePrice: serviceMap.get(a.serviceId)?.price ?? null,
  }));

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const totalAppointments = enriched.length;
  const pendingAppointments = enriched.filter(a => a.status === "pending").length;
  const confirmedAppointments = enriched.filter(a => a.status === "confirmed").length;
  const completedAppointments = enriched.filter(a => a.status === "completed").length;
  const cancelledAppointments = enriched.filter(a => a.status === "cancelled").length;

  const totalRevenue = enriched
    .filter(a => a.status === "completed")
    .reduce((sum, a) => sum + (a.servicePrice ?? 0), 0);

  const monthlyRevenue = enriched
    .filter(a => a.status === "completed" && new Date(a.createdAt) >= startOfMonth)
    .reduce((sum, a) => sum + (a.servicePrice ?? 0), 0);

  const recentAppointments = enriched.slice(0, 10);

  res.json(GetAdminStatsResponse.parse({
    totalAppointments,
    pendingAppointments,
    confirmedAppointments,
    completedAppointments,
    cancelledAppointments,
    totalRevenue,
    monthlyRevenue,
    recentAppointments,
  }));
});

// --- Service catalogue management (admin-owned source of truth) ---------------

// Lists ALL services, including inactive ones (the public /services endpoint
// only returns active ones), so the admin can re-activate or edit any service.
router.get("/admin/services", requireAdminAuth, async (_req, res): Promise<void> => {
  const services = await db.select().from(servicesTable).orderBy(servicesTable.id);
  res.json(ListAdminServicesResponse.parse(services.map(serializeService)));
});

router.post("/admin/services", requireAdminAuth, async (req, res): Promise<void> => {
  const parsed = CreateServiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const d = parsed.data;
  const [created] = await db
    .insert(servicesTable)
    .values({
      name: d.name,
      description: d.description,
      nameFr: d.nameFr ?? null,
      descriptionFr: d.descriptionFr ?? null,
      duration: d.duration,
      // Prices are canonical FCFA; stored as a numeric string.
      price: String(d.price),
      category: d.category,
      isActive: d.isActive ?? true,
    })
    .returning();
  res.status(201).json(UpdateServiceResponse.parse(serializeService(created)));
});

router.patch("/admin/services/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateServiceParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateServiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const d = parsed.data;
  const updateData: Record<string, unknown> = {};
  if (d.name !== undefined) updateData.name = d.name;
  if (d.description !== undefined) updateData.description = d.description;
  if (d.nameFr !== undefined) updateData.nameFr = d.nameFr;
  if (d.descriptionFr !== undefined) updateData.descriptionFr = d.descriptionFr;
  if (d.duration !== undefined) updateData.duration = d.duration;
  if (d.price !== undefined) updateData.price = String(d.price);
  if (d.category !== undefined) updateData.category = d.category;
  if (d.isActive !== undefined) updateData.isActive = d.isActive;

  if (Object.keys(updateData).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [updated] = await db
    .update(servicesTable)
    .set(updateData)
    .where(eq(servicesTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Service not found" });
    return;
  }
  res.json(UpdateServiceResponse.parse(serializeService(updated)));
});

export default router;
