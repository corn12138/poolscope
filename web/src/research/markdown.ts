import type { Report } from "../model";
import { analyzePools, PRICE_SCREEN_PCT } from "./analyze";

// Provider names are untrusted text, not Markdown or HTML instructions.
const text = (value: string) =>
  value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)
    .replace(/[\\`*_[\]{}()#+.!|>-]/g, "\\$&");
const cell = (value: string | null) =>
  value === null
    ? "unknown"
    : /^-?\d+(\.\d+)?$/.test(value)
      ? value
      : text(value);
export function dataAttribution(report: Report) {
  return report.source === "CoinGecko API"
    ? {
        label: "Powered by CoinGecko API",
        url: "https://www.coingecko.com/en/api/",
      }
    : report.source === "GeckoTerminal"
      ? {
          label: "On-chain data provided by GeckoTerminal",
          url: "https://www.geckoterminal.com/",
        }
      : { label: `Source: ${report.source}`, url: null };
}
export function briefState(report: Report, now: number): string {
  if (report.cacheState === "demo")
    return "SYNTHETIC DEMO — not market evidence";
  if (
    report.cacheState === "stale" ||
    now - Date.parse(report.fetchedAt) > 300_000
  )
    return "STALE SNAPSHOT — refresh before using; original fetchedAt retained";
  return "POINT-IN-TIME SNAPSHOT — not a live executable quote";
}
export function researchMarkdown(report: Report, now = Date.now()): string {
  const r = analyzePools(report.pools);
  const source = dataAttribution(report);
  const state = briefState(report, now);
  const lines = [
    `# PoolScope research brief: ${text(report.symbol)}`,
    "",
    state,
    "",
    `- Mint: ${text(report.mint)}`,
    "- Network: Solana mainnet",
    `- Retrieved at: ${report.fetchedAt}`,
    `- Exported at: ${new Date(now).toISOString()}`,
    `- Cache state: ${report.cacheState}`,
    `- Coverage: first page only, ${r.sampleCount} of up to ${report.sampleLimit} indexed pools; not the whole market.`,
    report.cacheState === "demo"
      ? "- Source: synthetic fixture (not CoinGecko market data)."
      : source.url
        ? `- Source: [${source.label}](${source.url})`
        : `- ${text(source.label)}`,
    "",
    "## 1. Dependence on the largest observed pool",
    "",
    `Known nonnegative liquidity: ${r.liquidityKnown}/${r.sampleCount} pools.`,
    "",
    r.remainingPct === null
      ? "No positive known total: a removal percentage cannot be calculated."
      : `Excluding the largest pool leaves ${r.remainingPct}% of known sample liquidity (USD ${r.remainingLiquidity} of USD ${r.totalLiquidity}). The excluded pool contributes ${r.topSharePct}%.`,
    r.topPool && r.remainingPct !== null
      ? `Evidence: ${text(r.topPool.name)}; address ${text(r.topPool.address)}; reported liquidity USD ${cell(r.topPool.liquidityUsd)}.`
      : "",
    "This removes one observation, not an executed withdrawal, stress test, or estimate of tradeable depth. Missing liquidity is excluded, not imputed as zero.",
    "",
    "## 2. Agreement among observed prices",
    "",
    `Positive prices: ${r.priceKnown}/${r.sampleCount}. Unweighted median: ${r.medianPrice === null ? "unknown" : `USD ${r.medianPrice}`}.`,
    r.comparable
      ? `${r.outliers.length}/${r.priceKnown} prices differ strictly more than ${PRICE_SCREEN_PCT}% from this median.`
      : "Fewer than two positive prices: there is insufficient coverage to compare agreement.",
    `Method: abs(price - median) / median > ${PRICE_SCREEN_PCT}%. The threshold is a disclosed screening choice, not a safety standard. The median is not a fair value or oracle. Equal weighting lets thin pools affect it. Agreement within one indexer is not independent-source confirmation.`,
    ...r.outliers.map(
      ({ pool, deviationPct }) =>
        `- Screened pool: ${text(pool.name)}; address ${text(pool.address)}; price USD ${cell(pool.priceUsd)}; median deviation ${deviationPct}%.`,
    ),
    "",
    "## 3. Independent mint evidence and limits",
    "",
    report.cacheState === "demo"
      ? "No live mint verification for synthetic data."
      : report.mintEvidence
        ? `RPC status: ${text(report.mintEvidence.status)}; requested commitment: finalized; slot: ${report.mintEvidence.slot ?? "unknown"}; checked at: ${report.mintEvidence.checkedAt}.`
        : "Independent RPC evidence unavailable; mint status remains unknown.",
    "Mint base-structure verification does not attest pool reserves, asset safety, or price correctness. Token-2022 extensions are not audited. Indexer prices may be asynchronous. Fees, slippage and routing are not modelled; price differences are not executable profits.",
    "",
    "## Reproduction data",
    "",
    "All values below are the original decimal strings. Ratios use integer arithmetic and round only the final percentage to four decimals. The median retains its exact midpoint. No LLM-generated market claims or extra network calls are used.",
    "",
    "| Pool address | Name | DEX | Target token USD | Pool liquidity USD | 24h volume USD |",
    "| --- | --- | --- | --- | --- | --- |",
    ...report.pools.map(
      (p) =>
        `| ${text(p.address)} | ${text(p.name)} | ${text(p.dex)} | ${cell(p.priceUsd)} | ${cell(p.liquidityUsd)} | ${cell(p.volume24hUsd)} |`,
    ),
    "",
    "Source pool pages (not authenticity attestations):",
    "",
    ...(report.cacheState === "demo"
      ? ["No external links for synthetic pools."]
      : report.pools.map(
          (p) =>
            `- [${text(p.address)}](https://www.geckoterminal.com/solana/pools/${encodeURIComponent(p.address)})`,
        )),
    "",
    "## Snapshot warnings",
    "",
    ...report.warnings.map((w) => `- ${text(w)}`),
    "",
    "This exported document is editable and unsigned. Keep the matching JSON export for independent recalculation; it is not a cryptographic proof or investment recommendation.",
    "",
  ];
  return lines.join("\n");
}
