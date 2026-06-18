import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatFcfa(price: number | string): string {
  const n = Number(price)
  const fcfa = Number.isFinite(n) ? Math.round(n) : 0
  return `${fcfa.toLocaleString("fr-FR")} FCFA`
}

type LocalizableService = {
  name: string
  description: string
  nameFr?: string | null
  descriptionFr?: string | null
}

/**
 * Resolves a service's display name/description for the active language.
 * The DB base columns (`name`/`description`) stay English; `nameFr`/`descriptionFr`
 * carry the French copy. In French we fall back to the English base when a FR
 * value is missing, so a lookup miss never shows an empty string.
 */
export function localizedService(
  service: LocalizableService,
  language: string,
): { name: string; description: string } {
  if (language === "fr") {
    return {
      name: service.nameFr ?? service.name,
      description: service.descriptionFr ?? service.description,
    }
  }
  return { name: service.name, description: service.description }
}
