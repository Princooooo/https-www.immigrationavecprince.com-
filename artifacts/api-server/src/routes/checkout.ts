import { Router, type IRouter } from "express";
import Stripe from "stripe";
import { db, appointmentsTable, servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateCheckoutSessionBody } from "@workspace/api-zod";
import { sendConfirmationEmail } from "../lib/email";

const router: IRouter = Router();

function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  return new Stripe(key);
}

function getBaseUrl(req: { headers: Record<string, string | string[] | undefined> }): string {
  const domains = process.env.REPLIT_DOMAINS;
  if (domains) {
    return `https://${domains.split(",")[0]}`;
  }
  const host = req.headers["host"];
  return `http://${Array.isArray(host) ? host[0] : host}`;
}

router.post("/checkout/session", async (req, res) => {
  const parsed = CreateCheckoutSessionBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
  }

  const { appointmentId } = parsed.data;

  const [appointment] = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, appointmentId));

  if (!appointment) {
    return res.status(404).json({ error: "Appointment not found" });
  }

  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, appointment.serviceId));

  if (!service) {
    return res.status(404).json({ error: "Service not found" });
  }

  // Service prices are stored in FCFA. Stripe charges in CAD, so convert here.
  // Keep FCFA_PER_CAD in sync with the rate communicated to customers.
  const FCFA_PER_CAD = 440;
  const cadAmount = Number(service.price) / FCFA_PER_CAD;
  const priceInCents = Math.round(cadAmount * 100);

  if (priceInCents === 0) {
    await db
      .update(appointmentsTable)
      .set({ status: "confirmed" })
      .where(eq(appointmentsTable.id, appointmentId));
    // Free orientation call is confirmed immediately — send the confirmation
    // email with the PDF attached.
    void sendConfirmationEmail({
      id: appointment.id,
      clientName: appointment.clientName,
      clientEmail: appointment.clientEmail,
      serviceName: service.name,
      servicePrice: Number(service.price),
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      paymentMethod: appointment.paymentMethod,
    });
    return res.json({ url: null, isFree: true });
  }

  const stripe = getStripeClient();
  const baseUrl = getBaseUrl(req as any);

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: "cad",
          unit_amount: priceInCents,
          product_data: {
            name: service.name,
            description: service.description ?? undefined,
          },
        },
        quantity: 1,
      },
    ],
    mode: "payment",
    success_url: `${baseUrl}/book/success?appointmentId=${appointmentId}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/book?cancelled=1`,
    metadata: {
      appointmentId: String(appointmentId),
    },
    customer_email: appointment.clientEmail,
  });

  return res.json({ url: session.url, isFree: false });
});

export default router;
