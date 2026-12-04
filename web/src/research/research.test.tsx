import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  pool,
  snapshot,
  POOL_A,
  POOL_B,
  POOL_C,
} from "../compare/__tests__/fixtures";
import type { Report } from "../model";
import { analyzePools } from "./analyze";
import { briefState, researchMarkdown } from "./markdown";
import { ResearchBrief } from "./ResearchBrief";
import { downloadText } from "../download";

vi.mock("../download", () => ({ downloadText: vi.fn() }));
function report(overrides: Partial<Report> = {}): Report {
  return { ...snapshot(), mintEvidence: null, ...overrides };
}
const now = Date.parse("2026-12-04T00:01:00Z");

describe("evidence-derived research", () => {
  it("does not trust rounded headline aggregates or mutate input order", () => {
    const pools = [
      { ...pool(POOL_A), liquidityUsd: "20", priceUsd: "1" },
      { ...pool(POOL_B), liquidityUsd: "80", priceUsd: "2" },
      { ...pool(POOL_C), liquidityUsd: null, priceUsd: null },
    ];
    const r = analyzePools(pools);
    expect(r.topPool?.address).toBe(POOL_B);
    expect(r.totalLiquidity).toBe("100");
    expect(r.remainingPct).toBe("20.0000");
    expect(r.liquidityKnown).toBe(2);
    expect(r.priceKnown).toBe(2);
    expect(r.medianPrice).toBe("1.5");
    expect(r.outliers).toHaveLength(2);
    expect(pools[0].address).toBe(POOL_A);
  });
  it("keeps unknown and zero-total cases distinct", () => {
    expect(analyzePools([])).toMatchObject({
      totalLiquidity: null,
      remainingPct: null,
      medianPrice: null,
      comparable: false,
    });
    const r = analyzePools([
      { ...pool(POOL_A), liquidityUsd: "0", priceUsd: "0" },
      { ...pool(POOL_B), liquidityUsd: null, priceUsd: null },
      { ...pool(POOL_C), liquidityUsd: "-1", priceUsd: "-1" },
    ]);
    expect(r).toMatchObject({
      liquidityKnown: 1,
      totalLiquidity: "0",
      remainingPct: null,
      priceKnown: 0,
      medianPrice: null,
    });
  });
  it("treats a single positive price as insufficient agreement evidence", () => {
    expect(analyzePools([pool()])).toMatchObject({
      medianPrice: "1",
      comparable: false,
      outliers: [],
      remainingPct: "0.0000",
    });
  });
  it("uses a strict 10 percent threshold without floating point loss", () => {
    const r = analyzePools(
      ["0.9", "1", "1", "1.1", "1.1000000000000000001"].map((priceUsd, i) => ({
        ...pool(String(i)),
        priceUsd,
      })),
    );
    expect(r.medianPrice).toBe("1");
    expect(r.outliers.map((p) => p.pool.address)).toEqual(["4"]);
    // Display rounding does not decide membership at the threshold.
    expect(r.outliers[0].deviationPct).toBe("10.0000");
  });
  it("preserves the exact midpoint of even tiny-price observations", () => {
    const r = analyzePools([
      { ...pool(POOL_A), priceUsd: "0.00000000000000000001" },
      { ...pool(POOL_B), priceUsd: "0.00000000000000000002" },
    ]);
    expect(r.medianPrice).toBe("0.000000000000000000015");
    expect(r.deviations.map((p) => p.deviationPct)).toEqual([
      "-33.3333",
      "33.3333",
    ]);
  });
  it("preserves amounts above Number's integer precision and stable ties", () => {
    const r = analyzePools([
      { ...pool(POOL_B), liquidityUsd: "9007199254740993.01" },
      { ...pool(POOL_A), liquidityUsd: "9007199254740993.01" },
    ]);
    expect(r.totalLiquidity).toBe("18014398509481986.02");
    expect(r.remainingLiquidity).toBe("9007199254740993.01");
    expect(r.remainingPct).toBe("50.0000");
    expect(r.topPool?.address).toBe(POOL_A);
  });
});

describe("research artifact integrity", () => {
  it("retains timestamps, raw data and attribution without leaking endpoints", () => {
    const r = report({
      source: "CoinGecko API",
      sourceUrl: "https://private.invalid/?key=do-not-export",
      pools: [{ ...pool(), priceUsd: "1.0023" }],
    });
    const md = researchMarkdown(r, now);
    expect(md).toContain(r.fetchedAt);
    expect(md).toContain("Powered by CoinGecko API");
    expect(md).toContain("https://www.coingecko.com/en/api/");
    expect(md).toContain("1.0023");
    expect(md).toContain(POOL_A);
    expect(md).toContain("not a cryptographic proof");
    expect(md).not.toContain("private.invalid");
  });
  it("marks both old-cache and aged-on-screen exports stale, with demo priority", () => {
    expect(briefState(report({ cacheState: "stale" }), now)).toContain("STALE");
    expect(briefState(report(), now + 300_000)).toContain("STALE");
    expect(briefState(report(), now)).toContain("POINT-IN-TIME");
    const md = researchMarkdown(report({ cacheState: "demo" }), now + 300_000);
    expect(md).toContain("SYNTHETIC DEMO");
    expect(md).toContain("No live mint verification");
    expect(md).not.toContain("https://www.geckoterminal.com/solana/pools/");
  });
  it("escapes untrusted names rather than introducing active Markdown", () => {
    const md = researchMarkdown(
      report({
        pools: [
          {
            ...pool(),
            name: "x | [open](https://evil.invalid)\n<script>run()</script>",
          },
        ],
      }),
      now,
    );
    expect(md).not.toContain("<script>");
    expect(md).not.toContain("[open](https://evil.invalid)");
    expect(md).toContain("\\| \\[open\\]");
    expect(md).toContain("&lt;script&gt;");
  });
  it("exports only the currently rendered mint after a query switch", () => {
    const view = render(<ResearchBrief report={report()} />);
    const changed = report({ mint: POOL_B, cacheState: "demo", pools: [] });
    view.rerender(<ResearchBrief report={changed} />);
    expect(screen.getByText(/报价样本不足/)).toBeInTheDocument();
    expect(screen.getByText(/模拟样本 · 以下结论/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "↓ 下载英文简报" }));
    const [md, , filename] = vi.mocked(downloadText).mock.calls.at(-1)!;
    expect(md).toContain(POOL_B);
    expect(md).toContain("SYNTHETIC DEMO");
    expect(filename).toContain(POOL_B);
  });
});
