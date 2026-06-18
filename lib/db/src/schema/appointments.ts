import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const appointmentsTable = pgTable("appointments", {
  id: serial("id").primaryKey(),
  clientName: text("client_name").notNull(),
  clientEmail: text("client_email").notNull(),
  clientPhone: text("client_phone").notNull(),
  serviceId: integer("service_id").notNull(),
  date: text("date"),
  timeSlot: text("time_slot"),
  status: text("status").notNull().default("pending"),
  notes: text("notes"),
  paymentStatus: text("payment_status"),
  paymentMethod: text("payment_method"),
  // Set the moment a confirmation email is dispatched, used as an atomic guard so
  // exactly one confirmation (with PDF) is ever sent per appointment.
  confirmationEmailSentAt: timestamp("confirmation_email_sent_at", { withTimezone: true }),
  // Set the moment the 24h-before reminder email is dispatched, used as an atomic
  // guard so exactly one reminder is ever sent per appointment.
  reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAppointmentSchema = createInsertSchema(appointmentsTable).omit({
  id: true,
  createdAt: true,
  confirmationEmailSentAt: true,
  reminderSentAt: true,
});
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointmentsTable.$inferSelect;
