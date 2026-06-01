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
