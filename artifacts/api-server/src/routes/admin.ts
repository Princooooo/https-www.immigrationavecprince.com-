import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db, appointmentsTable, servicesTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { GetAdminStatsResponse } from "@workspace/api-zod";
import crypto from "crypto";

const router: IRouter = Router();

function getExpectedToken(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.SESSION_SECRET ?? "fallback-secret";
  if (!password) return null;
  return crypto.createHmac("sha256", secret).update(password).digest("hex");
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const expectedToken = getExpectedToken();
  if (!expectedToken) {
    next();
    return;
  }
  const auth = req.headers.authorization;
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token || token !== expectedToken) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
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
  const token = getExpectedToken()!;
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

export default router;
