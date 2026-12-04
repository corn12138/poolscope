import type { Pool } from "../model";

export const PRICE_SCREEN_PCT = 10;

// One common scale preserves every input digit, including sub-cent tokens.
// Missing, negative and malformed values never become zero observations.
function valid(value: string | null): value is string {
  return value !== null && value.length <= 110 && /^\d+(\.\d+)?$/.test(value);
}
function places(value: string) {
  return (value.split(".")[1] ?? "").length;
}
function units(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole + fraction.padEnd(scale, "0"));
}
function decimal(value: bigint, scale: number): string {
  if (scale === 0) return String(value);
  const digits = value.toString().padStart(scale + 1, "0");
  return `${digits.slice(0, -scale)}.${digits.slice(-scale)}`
    .replace(/0+$/, "")
    .replace(/\.$/, "");
}
function percent(numerator: bigint, denominator: bigint): string {
  const magnitude = (numerator < 0n ? -numerator : numerator) * 1_000_000n;
  const rounded =
    magnitude / denominator +
    ((magnitude % denominator) * 2n >= denominator ? 1n : 0n);
  const digits = rounded.toString().padStart(5, "0");
  return `${numerator < 0n && rounded !== 0n ? "-" : ""}${digits.slice(0, -4)}.${digits.slice(-4)}`;
}

export function analyzePools(pools: Pool[]) {
  const liquid = pools.filter((p) => valid(p.liquidityUsd));
  const prices = pools.filter(
    (p) => valid(p.priceUsd) && /[1-9]/.test(p.priceUsd),
  );
  const liquidityScale = Math.max(
    0,
    ...liquid.map((p) => places(p.liquidityUsd!)),
  );
  const priceScale = Math.max(0, ...prices.map((p) => places(p.priceUsd!)));
  const amounts = liquid.map((pool) => ({
    pool,
    value: units(pool.liquidityUsd!, liquidityScale),
  }));
  // Address ordering gives ties a stable witness independent of provider order.
  amounts.sort((a, b) =>
    a.value === b.value
      ? a.pool.address < b.pool.address
        ? -1
        : a.pool.address > b.pool.address
          ? 1
          : 0
      : a.value > b.value
        ? -1
        : 1,
  );
  const total = amounts.reduce((sum, p) => sum + p.value, 0n);
  const top = amounts[0];
  const sorted = prices
    .map((pool) => ({ pool, value: units(pool.priceUsd!, priceScale) }))
    .sort((a, b) => (a.value < b.value ? -1 : a.value > b.value ? 1 : 0));
  const middle = Math.floor(sorted.length / 2);
  // Store twice the median, so even-sized samples do not round the midpoint.
  const twiceMedian =
    sorted.length === 0
      ? 0n
      : sorted.length % 2
        ? sorted[middle].value * 2n
        : sorted[middle - 1].value + sorted[middle].value;
  const deviations = sorted.map(({ pool, value }) => {
    const difference = value * 2n - twiceMedian;
    const absolute = difference < 0n ? -difference : difference;
    return {
      pool,
      deviationPct: percent(difference, twiceMedian),
      outside: absolute * 100n > twiceMedian * BigInt(PRICE_SCREEN_PCT),
    };
  });
  return {
    sampleCount: pools.length,
    liquidityKnown: liquid.length,
    priceKnown: prices.length,
    totalLiquidity: liquid.length ? decimal(total, liquidityScale) : null,
    topPool: top?.pool ?? null,
    topSharePct: top && total > 0n ? percent(top.value, total) : null,
    remainingPct: top && total > 0n ? percent(total - top.value, total) : null,
    remainingLiquidity:
      top && total > 0n ? decimal(total - top.value, liquidityScale) : null,
    medianPrice:
      twiceMedian > 0n ? decimal(twiceMedian * 5n, priceScale + 1) : null,
    comparable: prices.length >= 2,
    outliers: prices.length >= 2 ? deviations.filter((p) => p.outside) : [],
    deviations,
  };
}
export type Research = ReturnType<typeof analyzePools>;
