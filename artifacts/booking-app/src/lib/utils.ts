import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const CAD_TO_FCFA = 440

export function formatFcfa(cadPrice: number | string): string {
  const cad = Number(cadPrice)
  const fcfa = Number.isFinite(cad) ? Math.round(cad * CAD_TO_FCFA) : 0
  return `${fcfa.toLocaleString("fr-FR")} FCFA`
}
