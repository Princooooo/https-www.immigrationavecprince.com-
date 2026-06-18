import { db, servicesTable } from "@workspace/db";
import { and, eq, isNull, sql } from "drizzle-orm";
import { logger } from "./logger";

type CanonicalService = {
  id: number;
  name: string;
  description: string;
  nameFr: string;
  descriptionFr: string;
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
    nameFr: "Appel d'orientation",
    descriptionFr:
      "Un appel individuel d'une heure pour discuter de vos objectifs d'études au Canada, comprendre votre situation et tracer votre parcours d'immigration.",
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
    nameFr: "Permis d'études seulement",
    descriptionFr:
      "Accompagnement complet pour votre demande de permis d'études : liste de documents, lettre d'explication et révision experte avant la soumission à IRCC.",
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
    nameFr: "CAQ seulement",
    descriptionFr:
      "Accompagnement pour l'obtention de votre Certificat d'acceptation du Québec (CAQ) — préparation et soumission des documents.",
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
    nameFr: "Admission seulement",
    descriptionFr:
      "Aide à vos demandes d'admission dans les établissements canadiens : sélection d'école, préparation et soumission du dossier.",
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
    nameFr: "Accompagnement toute la procédure",
    descriptionFr:
      "Accompagnement complet de A à Z : admission, CAQ, permis d'études et planification — tout votre parcours d'immigration au Canada.",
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
    nameFr: "Visa Visiteur",
    descriptionFr:
      "Accompagnement complet pour votre demande de visa visiteur canadien (VRT) : préparation des documents, aide à la lettre d'invitation et révision experte avant la soumission à IRCC.",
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
    nameFr: "Permis de travail post-diplôme",
    descriptionFr:
      "Accompagnement complet pour votre demande de permis de travail post-diplôme (PTPD) : vérification d'admissibilité, préparation des documents et révision experte avant la soumission à IRCC.",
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
    nameFr: "Entrée Express",
    descriptionFr:
      "Accompagnement complet pour votre profil Entrée Express : évaluation de l'admissibilité, optimisation des points, préparation des documents et conseils experts vers la résidence permanente canadienne.",
    duration: 60,
    price: "250000.00",
    category: "express-entry",
    isActive: true,
  },
];

/**
 * Seeds the canonical service catalogue.
 *
 * Services are now ADMIN-EDITABLE (price, name, activation, etc. can be changed
 * from the admin panel), so the database — not code — is the source of truth for
 * existing rows. Seeding therefore only INSERTS rows that are missing (so an
 * empty/fresh database still self-heals to a working catalogue) and never
 * overwrites an existing row's admin-owned fields. Editing CANONICAL_SERVICES no
 * longer rewrites live prices on deploy; change those in the admin panel instead.
 *
 * The one exception is a one-time backfill of the French columns (name_fr /
 * description_fr) for legacy rows created before those columns existed: it fills
 * them only when NULL, so it can't clobber an admin's later French edits.
 */
export async function seedServices(): Promise<void> {
  await db.transaction(async (tx) => {
    for (const service of CANONICAL_SERVICES) {
      await tx
        .insert(servicesTable)
        .values(service)
        .onConflictDoNothing({ target: servicesTable.id });
    }

    // Backfill French for legacy rows that predate the *_fr columns, without
    // touching admin-owned fields or overwriting existing French edits.
    for (const service of CANONICAL_SERVICES) {
      await tx
        .update(servicesTable)
        .set({ nameFr: service.nameFr, descriptionFr: service.descriptionFr })
        .where(and(eq(servicesTable.id, service.id), isNull(servicesTable.nameFr)));
    }

    // Keep the serial sequence ahead of the explicitly-inserted ids so
    // admin-created services get fresh ids (9, 10, ...).
    await tx.execute(
      sql`SELECT setval(pg_get_serial_sequence('services', 'id'), (SELECT COALESCE(MAX(id), 1) FROM services))`,
    );
  });

  logger.info(
    { count: CANONICAL_SERVICES.length },
    "Service catalogue seeded (insert-if-missing)",
  );
}
