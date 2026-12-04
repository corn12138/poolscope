export function money(value: string | null, compact = false): string {
  if (value === null) return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  if (n > 0 && n < 0.000001) return `$${n.toExponential(3)}`;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 2 : n < 1 ? 8 : 4,
  }).format(n);
}
export function percent(value: string | null, signed = false): string {
  if (value === null) return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return `${signed && n > 0 ? "+" : ""}${n.toFixed(2)}%`;
}
export const shortAddress = (value: string) =>
  `${value.slice(0, 5)}…${value.slice(-5)}`;
