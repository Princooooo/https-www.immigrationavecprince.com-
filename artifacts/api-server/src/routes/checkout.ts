import { Router, type IRouter } from "express";
import Stripe from "stripe";
import { db, appointmentsTable, servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateCheckoutSessionBody } from "@workspace/api-zod";

const router: IRouter = Router();

const WAVE_API_BASE = "https://api.wave.com/v1";

function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  return new Stripe(key);
}

function getWaveApiKey(): string {
  const key = process.env.WAVE_API_KEY;
  if (!key) throw new Error("WAVE_API_KEY is not set");
  return key;
}

// Wave (Senegal mobile money) charges in XOF, which is the same currency as the
// FCFA prices stored on each service. So no conversion happens here: the customer
// pays the exact displayed price. The amount is locked into the Wave checkout
// session server-side and cannot be edited by the customer.
function fcfaToWaveAmount(price: string | number): string {
  return String(Math.round(Number(price)));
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

router.post("/checkout/wave-session", async (req, res) => {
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

  const amount = fcfaToWaveAmount(service.price);
  if (Number(amount) <= 0) {
    return res.status(400).json({ error: "Service is free; Wave payment is not required" });
  }

  const baseUrl = getBaseUrl(req as any);

  let waveResponse: Response;
  try {
    waveResponse = await fetch(`${WAVE_API_BASE}/checkout/sessions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getWaveApiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount,
        currency: "XOF",
        success_url: `${baseUrl}/book/success?appointmentId=${appointmentId}`,
        error_url: `${baseUrl}/book?cancelled=1`,
        client_reference: String(appointmentId),
      }),
    });
  } catch (err) {
    req.log.error({ err }, "Wave checkout session request failed");
    return res.status(502).json({ error: "Could not reach Wave" });
  }

  if (!waveResponse.ok) {
    const text = await waveResponse.text();
    req.log.error({ status: waveResponse.status, body: text }, "Wave checkout session creation failed");
    return res.status(502).json({ error: "Could not create Wave checkout session" });
  }

  const session = (await waveResponse.json()) as { id?: string; wave_launch_url?: string };
  if (!session.id || !session.wave_launch_url) {
    req.log.error({ session }, "Wave checkout session missing id or launch url");
    return res.status(502).json({ error: "Invalid Wave checkout session" });
  }

  await db
    .update(appointmentsTable)
    .set({ paymentRef: session.id })
    .where(eq(appointmentsTable.id, appointmentId));

  return res.json({ url: session.wave_launch_url });
});

router.post("/checkout/wave-confirm", async (req, res) => {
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

  if (appointment.paymentStatus === "paid") {
    return res.json({ paymentStatus: "paid" });
  }

  if (!appointment.paymentRef) {
    return res.json({ paymentStatus: "pending" });
  }

  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, appointment.serviceId));

  if (!service) {
    return res.status(404).json({ error: "Service not found" });
  }

  let waveResponse: Response;
  try {
    waveResponse = await fetch(`${WAVE_API_BASE}/checkout/sessions/${appointment.paymentRef}`, {
      headers: { Authorization: `Bearer ${getWaveApiKey()}` },
    });
  } catch (err) {
    req.log.error({ err }, "Wave checkout status request failed");
    return res.status(502).json({ error: "Could not reach Wave" });
  }

  if (!waveResponse.ok) {
    const text = await waveResponse.text();
    req.log.error({ status: waveResponse.status, body: text }, "Wave checkout status lookup failed");
    return res.status(502).json({ error: "Could not verify Wave payment" });
  }

  const session = (await waveResponse.json()) as { payment_status?: string; amount?: string };

  const expectedAmount = fcfaToWaveAmount(service.price);
  const amountMatches = session.amount !== undefined && Number(session.amount) === Number(expectedAmount);

  if (session.payment_status === "succeeded" && amountMatches) {
    await db
      .update(appointmentsTable)
      .set({ paymentStatus: "paid", status: "confirmed" })
      .where(eq(appointmentsTable.id, appointmentId));
    return res.json({ paymentStatus: "paid" });
  }

  if (session.payment_status === "succeeded" && !amountMatches) {
    // Amount mismatch should not happen with a locked session, but never confirm
    // an appointment unless the exact displayed price was paid.
    req.log.warn(
      { appointmentId, expected: expectedAmount, paid: session.amount },
      "Wave payment amount did not match the service price; not confirming",
    );
    return res.json({ paymentStatus: "failed" });
  }

  return res.json({ paymentStatus: "pending" });
});

export default router;
