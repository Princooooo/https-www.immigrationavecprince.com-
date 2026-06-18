import { db, appointmentsTable, servicesTable } from "@workspace/db";
import { and, eq, isNull, isNotNull, ne } from "drizzle-orm";
import { sendReminderEmail } from "./email";
import { logger } from "./logger";

const HOUR_MS = 60 * 60 * 1000;

/**
 * The calendar day (Senegal/GMT) exactly one day ahead. Appointment dates are
 * stored as "YYYY-MM-DD" strings in Senegal time (GMT/UTC+0), so we compare
 * against the same calendar.
 */
function tomorrowGmt(): string {
  return new Date(Date.now() + 24 * HOUR_MS).toISOString().slice(0, 10);
}

/**
 * Finds tomorrow's scheduled appointments that are going ahead (confirmed or
 * paid) and haven't been reminded yet, and sends each a reminder. The send is
 * itself idempotent (atomic claim on reminderSentAt), so running this sweep
 * repeatedly — or from multiple instances — never double-sends.
 */
export async function runReminderSweep(): Promise<void> {
  const targetDate = tomorrowGmt();

  const rows = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.date, targetDate),
        isNotNull(appointmentsTable.timeSlot),
        isNull(appointmentsTable.reminderSentAt),
        ne(appointmentsTable.status, "cancelled"),
      ),
    );

  // Only remind appointments that are actually going ahead.
  const due = rows.filter(
    (a) => a.status === "confirmed" || a.paymentStatus === "paid",
  );
  if (due.length === 0) return;

  for (const appt of due) {
    const [service] = await db
      .select()
      .from(servicesTable)
      .where(eq(servicesTable.id, appt.serviceId));

    await sendReminderEmail({
      id: appt.id,
      clientName: appt.clientName,
      clientEmail: appt.clientEmail,
      clientPhone: appt.clientPhone,
      serviceName: service?.name ?? null,
      servicePrice: service ? Number(service.price) : null,
      date: appt.date,
      timeSlot: appt.timeSlot,
      paymentMethod: appt.paymentMethod,
    });
  }

  logger.info({ count: due.length, targetDate }, "Reminder sweep processed");
}

let timer: NodeJS.Timeout | null = null;

/**
 * Starts the hourly reminder sweep (runs once immediately, then every hour).
 * Idempotent: calling it more than once is a no-op. Errors are logged, never
 * thrown, so a failed sweep can't crash the server.
 */
export function startReminderScheduler(): void {
  if (timer) return;
  const run = () => {
    void runReminderSweep().catch((err) =>
      logger.error({ err }, "Reminder sweep failed"),
    );
  };
  run();
  timer = setInterval(run, HOUR_MS);
  // Don't keep the event loop alive solely for the timer.
  timer.unref?.();
}
