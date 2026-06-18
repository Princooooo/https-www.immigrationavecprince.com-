import MailComposer from "nodemailer/lib/mail-composer/index.js";
import { ReplitConnectors } from "@replit/connectors-sdk";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { db, appointmentsTable } from "@workspace/db";
import { and, eq, isNull } from "drizzle-orm";
import { logger } from "./logger";

const BUSINESS_NAME = "Prince — Conseiller en Immigration";
// Replies go to the consultant's mailbox even though we send via Gmail.
const REPLY_TO = "immigrationavecprince@yahoo.com";
// New-booking alerts are sent to the consultant's own inbox (phone notification).
const ADMIN_NOTIFY_EMAIL = "immigrationavecprince@yahoo.com";
const GMAIL_CONNECTOR = "google-mail";
const BRAND = rgb(0.78, 0.063, 0.18);
const INK = rgb(0.1, 0.1, 0.12);
const MUTED = rgb(0.42, 0.42, 0.46);

export interface AppointmentEmailData {
  id: number;
  clientName: string;
  clientEmail: string;
  clientPhone?: string | null;
  serviceName: string | null;
  servicePrice: number | null;
  date: string | null;
  timeSlot: string | null;
  paymentMethod: string | null;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.REPLIT_CONNECTORS_HOSTNAME);
}

let cachedFromAddress: string | null = null;

/** Resolves the connected Gmail address (cached); used as the From sender. */
async function getFromAddress(): Promise<string> {
  if (cachedFromAddress) return cachedFromAddress;
  const connectors = new ReplitConnectors();
  const res = await connectors.proxy(GMAIL_CONNECTOR, "/gmail/v1/users/me/profile", {
    method: "GET",
  });
  if (!res.ok) {
    throw new Error(`Gmail profile lookup failed: ${res.status}`);
  }
  const profile = (await res.json()) as { emailAddress?: string };
  if (!profile.emailAddress) {
    throw new Error("Gmail profile returned no emailAddress");
  }
  cachedFromAddress = profile.emailAddress;
  return cachedFromAddress;
}

function formatFcfa(amount: number | null): string {
  const value = Math.round(Number(amount ?? 0));
  return `${value.toLocaleString("fr-FR").replace(/\u202f/g, " ")} FCFA`;
}

function scheduleLine(data: AppointmentEmailData): string | null {
  if (!data.date || !data.timeSlot) return null;
  return `${data.date} — ${data.timeSlot} (heure du Sénégal / Senegal time)`;
}

async function buildConfirmationPdf(data: AppointmentEmailData): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4 portrait
  const { width } = page.getSize();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const marginX = 56;
  let y = 770;

  // Header band
  page.drawRectangle({ x: 0, y: 792, width, height: 50, color: BRAND });
  page.drawText(BUSINESS_NAME, { x: marginX, y: 808, size: 16, font: bold, color: rgb(1, 1, 1) });

  y = 740;
  page.drawText("Confirmation de rendez-vous", { x: marginX, y, size: 22, font: bold, color: INK });
  y -= 22;
  page.drawText("Appointment confirmation", { x: marginX, y, size: 12, font, color: MUTED });

  y -= 40;
  page.drawText(`Référence / Reference : RDV-${data.id}`, { x: marginX, y, size: 11, font, color: MUTED });
  y -= 16;
  page.drawText(`Émis le / Issued : ${new Date().toISOString().slice(0, 10)}`, { x: marginX, y, size: 11, font, color: MUTED });

  y -= 30;
  page.drawLine({ start: { x: marginX, y }, end: { x: width - marginX, y }, thickness: 1, color: rgb(0.88, 0.88, 0.9) });

  const rows: Array<[string, string]> = [
    ["Client", data.clientName],
    ["Email", data.clientEmail],
    ["Service", data.serviceName ?? "—"],
  ];
  const schedule = scheduleLine(data);
  if (schedule) rows.push(["Date & heure / Date & time", schedule]);
  rows.push(["Montant / Amount", formatFcfa(data.servicePrice)]);
  rows.push([
    "Paiement / Payment",
    data.paymentMethod === "wave" ? "Wave" : data.paymentMethod === "stripe" ? "Carte / Card" : "—",
  ]);
  rows.push(["Statut / Status", "Payé & confirmé / Paid & confirmed"]);

  y -= 28;
  for (const [label, value] of rows) {
    page.drawText(label, { x: marginX, y, size: 10, font, color: MUTED });
    page.drawText(value, { x: marginX, y: y - 15, size: 13, font: bold, color: INK });
    y -= 40;
  }

  y -= 10;
  page.drawLine({ start: { x: marginX, y }, end: { x: width - marginX, y }, thickness: 1, color: rgb(0.88, 0.88, 0.9) });
  y -= 30;
  page.drawText("Merci de votre confiance. Nous avons hâte de vous accompagner.", {
    x: marginX, y, size: 11, font, color: MUTED,
  });
  y -= 16;
  page.drawText("Thank you for your trust. We look forward to assisting you.", {
    x: marginX, y, size: 11, font, color: MUTED,
  });

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}

function toBase64Url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Builds a raw RFC 822 message (with optional attachments) for the Gmail API. */
function buildRawMessage(options: {
  from: string;
  to: string;
  subject: string;
  html: string;
  attachments?: Array<{ filename: string; content: Buffer; contentType: string }>;
}): Promise<string> {
  return new Promise((resolve, reject) => {
    new MailComposer({
      from: options.from,
      to: options.to,
      replyTo: REPLY_TO,
      subject: options.subject,
      html: options.html,
      attachments: options.attachments,
    })
      .compile()
      .build((err, message) => {
        if (err) reject(err);
        else resolve(toBase64Url(message));
      });
  });
}

/**
 * Sends one email through the connected Gmail account (Replit connector, OAuth —
 * no SMTP password). Throws on failure so callers can react (e.g. roll back a
 * dedupe claim). When the connector is unavailable it is a no-op so bookings
 * still work. Recipient address is never logged (PII).
 */
async function sendMail(options: {
  to: string;
  subject: string;
  html: string;
  attachments?: Array<{ filename: string; content: Buffer; contentType: string }>;
}): Promise<void> {
  if (!isEmailConfigured()) {
    logger.warn("Email not configured (Gmail connector unavailable); skipping send");
    return;
  }
  const from = `${BUSINESS_NAME} <${await getFromAddress()}>`;
  const raw = await buildRawMessage({ ...options, from });
  const connectors = new ReplitConnectors();
  const res = await connectors.proxy(GMAIL_CONNECTOR, "/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ raw }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Gmail send failed: ${res.status} ${detail}`);
  }
  logger.info({ subject: options.subject }, "Email sent");
}

function emailShell(bodyFr: string, bodyEn: string): string {
  const footer = bodyEn
    ? `<hr style="border:none;border-top:1px solid #eee;margin:24px 0" />
      <div style="color:#6b6b72;font-size:13px">${bodyEn}</div>`
    : "";
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1a1a1f">
    <div style="background:#c81030;padding:20px 24px;border-radius:12px 12px 0 0">
      <div style="color:#fff;font-size:18px;font-weight:bold">${BUSINESS_NAME}</div>
    </div>
    <div style="border:1px solid #eee;border-top:none;border-radius:0 0 12px 12px;padding:24px">
      ${bodyFr}
      ${footer}
    </div>
  </div>`;
}

function detailsTable(data: AppointmentEmailData): string {
  const schedule = scheduleLine(data);
  const rows = [
    ["Service", data.serviceName ?? "—"],
    ...(schedule ? [["Date & heure", schedule]] : []),
    ["Montant", formatFcfa(data.servicePrice)],
  ];
  return `<table style="width:100%;border-collapse:collapse;margin:16px 0">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 0;color:#6b6b72;font-size:14px">${k}</td><td style="padding:6px 0;text-align:right;font-weight:bold;font-size:14px">${v}</td></tr>`,
    )
    .join("")}</table>`;
}

/** Sent right after booking when payment is still pending (paid services only). */
export async function sendBookingReceivedEmail(data: AppointmentEmailData): Promise<void> {
  try {
    await sendBookingReceivedEmailInner(data);
  } catch (err) {
    logger.error({ err, appointmentId: data.id }, "Failed to send booking-received email");
  }
}

async function sendBookingReceivedEmailInner(data: AppointmentEmailData): Promise<void> {
  const isWave = data.paymentMethod === "wave";
  const payFr = isWave
    ? `Pour confirmer votre rendez-vous, veuillez compléter votre paiement <b>Wave</b> de <b>${formatFcfa(
        data.servicePrice,
      )}</b>. Votre rendez-vous sera confirmé dès réception du paiement.`
    : `Nous confirmerons votre rendez-vous dès réception de votre paiement.`;
  const payEn = isWave
    ? `To confirm your appointment, please complete your <b>Wave</b> payment of <b>${formatFcfa(
        data.servicePrice,
      )}</b>. Your appointment will be confirmed once the payment is received.`
    : `We will confirm your appointment as soon as your payment is received.`;

  const bodyFr = `
    <p style="font-size:16px">Bonjour ${data.clientName},</p>
    <p style="font-size:15px;line-height:1.5">Nous avons bien reçu votre demande de rendez-vous. 🎉</p>
    ${detailsTable(data)}
    <p style="font-size:15px;line-height:1.5">${payFr}</p>`;
  const bodyEn = `
    <p>Hello ${data.clientName},</p>
    <p>We have received your appointment request.</p>
    <p>${payEn}</p>`;

  await sendMail({
    to: data.clientEmail,
    subject: "Votre demande de rendez-vous / Your booking request",
    html: emailShell(bodyFr, bodyEn),
  });
}

/**
 * Notifies the consultant of every new booking (free or paid) so they get an
 * instant alert on their phone via their email app. Never throws
 * (safe for fire-and-forget callers).
 */
export async function sendAdminBookingNotification(
  data: AppointmentEmailData,
  opts: { paid?: boolean } = {},
): Promise<void> {
  try {
    const paid = opts.paid ?? false;
    const schedule = scheduleLine(data);
    const rows: Array<[string, string]> = [
      ["Client", data.clientName],
      ["Email", data.clientEmail],
      ["Téléphone", data.clientPhone ?? "—"],
      ["Service", data.serviceName ?? "—"],
      ...(schedule ? [["Date & heure", schedule] as [string, string]] : []),
      ["Montant", formatFcfa(data.servicePrice)],
      ["Paiement", data.paymentMethod === "wave" ? "Wave" : "Carte"],
    ];
    const table = `<table style="width:100%;border-collapse:collapse;margin:16px 0">${rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:6px 0;color:#6b6b72;font-size:14px">${k}</td><td style="padding:6px 0;text-align:right;font-weight:bold;font-size:14px">${v}</td></tr>`,
      )
      .join("")}</table>`;
    // Two contexts: a verified card payment (paid) vs. a manual Wave request the
    // consultant still has to verify in their Wave account and mark paid.
    const heading = paid
      ? "Nouvelle réservation payée 🎉"
      : "Nouvelle demande Wave — paiement à vérifier ⏳";
    const cta = paid
      ? "Le paiement par carte a été reçu. La réservation est confirmée."
      : "Vérifiez la réception du paiement dans votre compte Wave, puis confirmez-la dans l'espace admin.";
    const bodyFr = `
      <p style="font-size:16px">${heading}</p>
      ${table}
      <p style="font-size:14px;color:#6b6b72">${cta}</p>`;
    const subject = paid
      ? `Réservation payée — ${data.clientName} (${data.serviceName ?? "service"})`
      : `Demande Wave à vérifier — ${data.clientName} (${data.serviceName ?? "service"})`;
    await sendMail({
      to: ADMIN_NOTIFY_EMAIL,
      subject,
      html: emailShell(bodyFr, ""),
    });
  } catch (err) {
    logger.error({ err, appointmentId: data.id }, "Failed to send admin booking notification");
  }
}

/**
 * Sent once the appointment is paid & confirmed; includes the PDF confirmation.
 *
 * Idempotent and crash-safe: it atomically claims `confirmationEmailSentAt` so
 * exactly one confirmation is ever sent per appointment even across retries or
 * concurrent triggers. If sending fails the claim is rolled back so a later
 * trigger can retry. Never throws (safe for fire-and-forget callers).
 */
export async function sendConfirmationEmail(data: AppointmentEmailData): Promise<void> {
  try {
    if (!isEmailConfigured()) {
      logger.warn({ appointmentId: data.id }, "Email not configured; skipping confirmation");
      return;
    }

    // Atomic claim: only the request that flips the timestamp from NULL proceeds.
    const claimed = await db
      .update(appointmentsTable)
      .set({ confirmationEmailSentAt: new Date() })
      .where(
        and(
          eq(appointmentsTable.id, data.id),
          isNull(appointmentsTable.confirmationEmailSentAt),
        ),
      )
      .returning({ id: appointmentsTable.id });

    if (claimed.length === 0) {
      logger.info({ appointmentId: data.id }, "Confirmation already sent; skipping");
      return;
    }

    try {
      await sendConfirmationEmailInner(data);
    } catch (err) {
      // Roll back so the confirmation can be retried by a future trigger. If the
      // rollback itself fails the claim stays set and retries are suppressed, so
      // surface it loudly rather than swallowing it.
      await db
        .update(appointmentsTable)
        .set({ confirmationEmailSentAt: null })
        .where(eq(appointmentsTable.id, data.id))
        .catch((rollbackErr) =>
          logger.error(
            { err: rollbackErr, appointmentId: data.id },
            "Failed to roll back confirmation claim; future retries are suppressed",
          ),
        );
      logger.error({ err, appointmentId: data.id }, "Failed to send confirmation email");
    }
  } catch (err) {
    logger.error({ err, appointmentId: data.id }, "Confirmation email handler crashed");
  }
}

/**
 * Sends a one-off reminder ~24h before a scheduled appointment (orientation
 * calls). Idempotent and crash-safe via an atomic claim on `reminderSentAt`:
 * exactly one reminder is ever sent per appointment, even if the sweep runs
 * concurrently or repeatedly. On send failure the claim is rolled back so a
 * later sweep can retry. Never throws (safe for fire-and-forget callers).
 */
export async function sendReminderEmail(data: AppointmentEmailData): Promise<void> {
  try {
    if (!isEmailConfigured()) {
      logger.warn({ appointmentId: data.id }, "Email not configured; skipping reminder");
      return;
    }

    // Atomic claim: only the sweep that flips the timestamp from NULL proceeds.
    const claimed = await db
      .update(appointmentsTable)
      .set({ reminderSentAt: new Date() })
      .where(
        and(
          eq(appointmentsTable.id, data.id),
          isNull(appointmentsTable.reminderSentAt),
        ),
      )
      .returning({ id: appointmentsTable.id });

    if (claimed.length === 0) {
      logger.info({ appointmentId: data.id }, "Reminder already sent; skipping");
      return;
    }

    try {
      await sendReminderEmailInner(data);
    } catch (err) {
      await db
        .update(appointmentsTable)
        .set({ reminderSentAt: null })
        .where(eq(appointmentsTable.id, data.id))
        .catch((rollbackErr) =>
          logger.error(
            { err: rollbackErr, appointmentId: data.id },
            "Failed to roll back reminder claim; future retries are suppressed",
          ),
        );
      logger.error({ err, appointmentId: data.id }, "Failed to send reminder email");
    }
  } catch (err) {
    logger.error({ err, appointmentId: data.id }, "Reminder email handler crashed");
  }
}

async function sendReminderEmailInner(data: AppointmentEmailData): Promise<void> {
  const schedule = scheduleLine(data);
  const bodyFr = `
    <p style="font-size:16px">Bonjour ${data.clientName},</p>
    <p style="font-size:15px;line-height:1.5">Petit rappel : votre rendez-vous avec ${BUSINESS_NAME} a lieu <b>demain</b>. ⏰</p>
    ${detailsTable(data)}
    <p style="font-size:15px;line-height:1.5">Merci de vous rendre disponible à l'heure prévue. Si vous devez modifier ou annuler, répondez simplement à ce courriel.</p>`;
  const bodyEn = `
    <p>Hello ${data.clientName},</p>
    <p>A quick reminder: your appointment is <b>tomorrow</b>${schedule ? ` (${schedule})` : ""}.</p>
    <p>Please be available at the scheduled time. To reschedule or cancel, just reply to this email.</p>`;

  await sendMail({
    to: data.clientEmail,
    subject: "Rappel : votre rendez-vous est demain / Reminder: your appointment is tomorrow",
    html: emailShell(bodyFr, bodyEn),
  });
}

async function sendConfirmationEmailInner(data: AppointmentEmailData): Promise<void> {
  const pdf = await buildConfirmationPdf(data);
  const schedule = scheduleLine(data);
  const meetingFr = schedule
    ? `Votre rendez-vous est fixé au <b>${schedule}</b>.`
    : `Nous vous contacterons pour organiser la suite.`;
  const meetingEn = schedule
    ? `Your appointment is scheduled for <b>${schedule}</b>.`
    : `We will contact you to arrange the next steps.`;

  const bodyFr = `
    <p style="font-size:16px">Bonjour ${data.clientName},</p>
    <p style="font-size:15px;line-height:1.5">Votre paiement a été reçu et votre rendez-vous est <b>confirmé</b>. ✅</p>
    ${detailsTable(data)}
    <p style="font-size:15px;line-height:1.5">${meetingFr}</p>
    <p style="font-size:14px;color:#6b6b72">Votre confirmation est jointe en PDF.</p>`;
  const bodyEn = `
    <p>Hello ${data.clientName},</p>
    <p>Your payment has been received and your appointment is <b>confirmed</b>.</p>
    <p>${meetingEn}</p>
    <p>Your confirmation is attached as a PDF.</p>`;

  await sendMail({
    to: data.clientEmail,
    subject: "Rendez-vous confirmé / Appointment confirmed",
    html: emailShell(bodyFr, bodyEn),
    attachments: [
      { filename: `confirmation-RDV-${data.id}.pdf`, content: pdf, contentType: "application/pdf" },
    ],
  });
}
