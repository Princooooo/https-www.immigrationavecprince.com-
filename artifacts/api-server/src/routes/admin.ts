import { Router, type IRouter } from "express";
import { db, appointmentsTable, servicesTable } from "@workspace/db";
import { eq, desc, count, sum } from "drizzle-orm";
import { GetAdminStatsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/admin/stats", async (_req, res): Promise<void> => {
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

export default router;
