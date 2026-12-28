export const EUR = "EUR";

export function formatMoney(cents: number, locale = "fr-FR", currency = EUR): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export function formatMoneyPlain(cents: number, currency = EUR): string {
  const s = (cents / 100).toFixed(2).replace(".", ",");
  const parts = s.split(",");
  const grouped = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return grouped + "," + parts[1] + " " + currency;
}

export function eurosToCents(v: number): number {
  return Math.round(v * 100);
}

export function centsToEuros(cents: number): number {
  return Math.round(cents) / 100;
}
