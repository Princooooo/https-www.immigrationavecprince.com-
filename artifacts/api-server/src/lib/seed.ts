import { db, servicesTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import { logger } from "./logger";

type CanonicalService = {
  id: number;
  name: string;
  description: string;
  duration: number;
  price: string;
  category: string;
  isActive: boolean;
};

const CANONICAL_SERVICES: CanonicalService[] = [
  {
    id: 1,
    name: "Orientation Call",
    description:
      "A 1-hour one-on-one call to discuss your study goals in Canada, understand your situation, and map out your immigration pathway.",
    duration: 60,
    price: "10000.00",
    category: "orientation",
    isActive: true,
  },
  {
    id: 2,
    name: "Study Permit Only",
    description:
      "Complete support for your study permit application: document checklist, letter of explanation, and expert review before submitting to IRCC.",
    duration: 60,
    price: "100000.00",
    category: "study-permit",
    isActive: true,
  },
  {
    id: 3,
    name: "CAQ Only",
    description:
      "Support for obtaining your Quebec Acceptance Certificate (CAQ) — document preparation and submission.",
    duration: 60,
    price: "50000.00",
    category: "caq",
    isActive: true,
  },
  {
    id: 4,
    name: "Admission Only",
    description:
      "Help with your admission applications to Canadian institutions: school selection, document preparation, and submission.",
    duration: 90,
    price: "50000.00",
    category: "admissions",
    isActive: true,
  },
  {
    id: 5,
    name: "Full Process Support",
    description:
      "Complete A-to-Z support: admission, CAQ, study permit, and planning — your entire Canadian immigration journey.",
    duration: 90,
    price: "150000.00",
    category: "consultation",
    isActive: true,
  },
  {
    id: 6,
    name: "Visitor Visa",
    description:
      "Complete support for your Canadian visitor visa (TRV) application: document preparation, invitation letter guidance, and expert review before submitting to IRCC.",
    duration: 60,
    price: "150000.00",
    category: "visitor-visa",
    isActive: true,
  },
  {
    id: 7,
    name: "Post-Graduation Work Permit",
    description:
      "Complete support for your Post-Graduation Work Permit (PGWP) application: eligibility check, document preparation, and expert review before submitting to IRCC.",
    duration: 60,
    price: "175000.00",
    category: "work-permit",
    isActive: true,
  },
  {
    id: 8,
    name: "Express Entry",
    description:
      "Complete support for your Express Entry profile: eligibility assessment, points optimization, document preparation, and expert guidance toward Canadian permanent residency.",
    duration: 60,
    price: "250000.00",
    category: "express-entry",
    isActive: true,
  },
];

/**
 * Ensures the canonical service catalogue exists and matches the values defined
 * in code. Service definitions (name, price in FCFA, duration, description) are
 * developer-owned data with no admin editing surface, so code is the source of
 * truth. Runs on every startup; it is idempotent (upsert by id), so it both
 * seeds an empty database and corrects drifted rows (e.g. a production database
 * that still holds old pricing).
 */
export async function seedServices(): Promise<void> {
  await db.transaction(async (tx) => {
    for (const service of CANONICAL_SERVICES) {
      await tx
        .insert(servicesTable)
        .values(service)
        .onConflictDoUpdate({
          target: servicesTable.id,
          set: {
            name: service.name,
            description: service.description,
            duration: service.duration,
            price: service.price,
            category: service.category,
            isActive: service.isActive,
          },
        });
    }

    // Keep the serial sequence ahead of the explicitly-inserted ids.
    await tx.execute(
      sql`SELECT setval(pg_get_serial_sequence('services', 'id'), (SELECT COALESCE(MAX(id), 1) FROM services))`,
    );
  });

  logger.info(
    { count: CANONICAL_SERVICES.length },
    "Service catalogue seeded/verified",
  );
}
