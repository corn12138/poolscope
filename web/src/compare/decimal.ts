export type Change =
  | { kind: "value"; percent: string; direction: -1 | 0 | 1 }
  | { kind: "missing" }
  | { kind: "zero" };

function decimal(value: string) {
  const [whole, fraction = ""] = value.split(".");
  return {
    units: BigInt(whole + fraction),
    scale: 10n ** BigInt(fraction.length),
  };
}

// Inputs have already passed the bounded nonnegative-decimal schema. Preserve
// all input digits, rounding only the final percentage to four decimal places.
export function change(before: string | null, after: string | null): Change {
  if (before === null || after === null) return { kind: "missing" };
  const a = decimal(before),
    b = decimal(after);
  if (a.units === 0n) return { kind: "zero" };
  const diff = b.units * a.scale - a.units * b.scale;
  const direction = diff < 0n ? -1 : diff > 0n ? 1 : 0;
  const numerator = (diff < 0n ? -diff : diff) * 100n * 10_000n;
  const denominator = b.scale * a.units;
  const rounded =
    numerator / denominator +
    ((numerator % denominator) * 2n >= denominator ? 1n : 0n);
  const digits = rounded.toString().padStart(5, "0");
  return {
    kind: "value",
    direction,
    percent: `${direction < 0 && rounded !== 0n ? "-" : ""}${digits.slice(0, -4)}.${digits.slice(-4)}`,
  };
}

export function changeLabel(value: Change): string {
  if (value.kind === "missing") return "未知（数据缺失）";
  if (value.kind === "zero") return "基线为零，无法计算";
  if (value.percent === "0.0000" && value.direction !== 0)
    return value.direction > 0 ? "上涨不足 0.0001%" : "下跌不足 0.0001%";
  return `${value.direction > 0 ? "+" : ""}${value.percent}%`;
}
