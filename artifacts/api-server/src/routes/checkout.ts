import { Router, type IRouter } from "express";
import Stripe from "stripe";
import { db, appointmentsTable, servicesTable } from "@workspace/db";
import { eq, and, ne } from "drizzle-orm";
import { CreateCheckoutSessionBody, ConfirmCheckoutBody } from "@workspace/api-zod";
import { sendConfirmationEmail, sendAdminBookingNotification } from "../lib/email";

const router: IRouter = Router();

function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  return new Stripe(key);
}

function firstHeader(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.split(",")[0]?.trim().toLowerCase() || undefined;
}

const CUSTOM_DOMAINS = ["www.immigrationavecprince.com", "immigrationavecprince.com"];

function allowedHosts(): Set<string> {
  const hosts = new Set<string>(CUSTOM_DOMAINS);
  for (const d of (process.env.REPLIT_DOMAINS ?? "").split(",")) {
    const trimmed = d.trim().toLowerCase();
    if (trimmed) hosts.add(trimmed);
  }
  return hosts;
}

function isLocalHost(host: string): boolean {
  return host.startsWith("localhost") || host.startsWith("127.0.0.1");
}

// Builds the public base URL for Stripe return URLs. The candidate host comes
// from request headers (so clients stay on whatever domain they're browsing),
// but it MUST be on an allowlist — these URLs are echoed back by Stripe, so an
// unvalidated host would be an open-redirect vector.
function getBaseUrl(req: { headers: Record<string, string | string[] | undefined> }): string {
  const allowed = allowedHosts();
  const candidate = firstHeader(req.headers["x-forwarded-host"]) ?? firstHeader(req.headers["host"]);

  if (candidate && allowed.has(candidate)) {
    return `https://${candidate}`;
  }
  if (candidate && isLocalHost(candidate)) {
    return `http://${candidate}`;
  }

  const firstReplitDomain = (process.env.REPLIT_DOMAINS ?? "").split(",")[0]?.trim();
  if (firstReplitDomain) {
    return `https://${firstReplitDomain}`;
  }
  return "http://localhost";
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
  // Set slightly below mid-market (banks reconvert CAD->FCFA at ~425) so the
  // amount the customer is actually debited stays close to the FCFA price shown.
  const FCFA_PER_CAD = 425;
  const cadAmount = Number(service.price) / FCFA_PER_CAD;
  const priceInCents = Math.round(cadAmount * 100);

  if (priceInCents === 0) {
    await db
      .update(appointmentsTable)
      .set({ status: "confirmed" })
      .where(eq(appointmentsTable.id, appointmentId));
    // Free service is confirmed immediately — send the client confirmation
    // (with PDF) and alert the consultant that it is already settled.
    const freeData = {
      id: appointment.id,
      clientName: appointment.clientName,
      clientEmail: appointment.clientEmail,
      clientPhone: appointment.clientPhone,
      serviceName: service.name,
      servicePrice: Number(service.price),
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      paymentMethod: appointment.paymentMethod,
    };
    void sendConfirmationEmail(freeData);
    void sendAdminBookingNotification(freeData, { paid: true });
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

// Called by the success page after a card payment. We verify the payment
// DIRECTLY with Stripe (rather than trusting the browser) before confirming the
// appointment, so this public endpoint can't be used to mark arbitrary bookings
// paid. On first successful verification it confirms the appointment and fires
// the client confirmation (with PDF) plus the consultant's "paid" notification.
router.post("/checkout/confirm", async (req, res) => {
  const parsed = ConfirmCheckoutBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
  }

  const { appointmentId, sessionId } = parsed.data;

  const [appointment] = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, appointmentId));

  if (!appointment) {
    return res.status(404).json({ error: "Appointment not found" });
  }

  // Already settled — idempotent no-op so refreshes don't re-send emails.
  if (appointment.paymentStatus === "paid") {
    return res.json({ paid: true });
  }

  const stripe = getStripeClient();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  const matchesAppointment = session.metadata?.appointmentId === String(appointmentId);
  if (!matchesAppointment || session.payment_status !== "paid") {
    return res.json({ paid: false });
  }

  // Atomic transition: only the request that actually flips paymentStatus to
  // "paid" proceeds to send emails, so concurrent confirm calls (e.g. double
  // page load) can't double-notify the consultant.
  const transitioned = await db
    .update(appointmentsTable)
    .set({ status: "confirmed", paymentStatus: "paid" })
    .where(and(eq(appointmentsTable.id, appointmentId), ne(appointmentsTable.paymentStatus, "paid")))
    .returning({ id: appointmentsTable.id });

  if (transitioned.length === 0) {
    return res.json({ paid: true });
  }

  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, appointment.serviceId));

  const emailData = {
    id: appointment.id,
    clientName: appointment.clientName,
    clientEmail: appointment.clientEmail,
    clientPhone: appointment.clientPhone,
    serviceName: service?.name ?? null,
    servicePrice: service ? Number(service.price) : null,
    date: appointment.date,
    timeSlot: appointment.timeSlot,
    paymentMethod: appointment.paymentMethod,
  };

  // Notify the consultant only now that a real card payment has gone through,
  // and send the client their confirmation (idempotent via the email claim).
  void sendConfirmationEmail(emailData);
  void sendAdminBookingNotification(emailData, { paid: true });

  return res.json({ paid: true });
});

export default router;
