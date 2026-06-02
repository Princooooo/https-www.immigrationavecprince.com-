export const WAVE_PAYMENT_URL = "https://pay.wave.com/m/M_sn_-vFSkqCLX6dp/c/sn/";

export type PaymentMethod = "stripe" | "wave";

// Wave merchant links accept ?a=<amount>&c=XOF to prefill the amount (in FCFA/XOF,
// the same currency as our stored prices) on the Wave payment page.
export function buildWaveUrl(amountFcfa: number | string): string {
  const amount = Math.round(Number(amountFcfa));
  return `${WAVE_PAYMENT_URL}?a=${amount}&c=XOF`;
}
