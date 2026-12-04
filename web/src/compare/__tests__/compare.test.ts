import { describe, expect, it } from "vitest";
import { parseSnapshot } from "../snapshot";
import { compareSnapshots } from "../compare";
import { change, changeLabel } from "../decimal";
import { snapshot, pool, POOL_A, POOL_B, POOL_C } from "./fixtures";
const later = "2026-12-04T01:00:00Z";

describe("imported observation boundaries", () => {
  it("accepts legacy exports but drops untrusted mint verification", () => {
    const result = parseSnapshot(
      JSON.stringify({ ...snapshot(), mintEvidence: { status: "verified" } }),
    );
    expect(result.network).toBeUndefined();
    expect(result).not.toHaveProperty("mintEvidence");
  });
  it.each([
    { pools: [pool(), pool()] },
    { network: "solana-devnet" },
    { schemaVersion: 2 },
    { sampleLimit: 100 },
    { pools: [{ ...pool(), address: "fake" }] },
    { pools: [{ ...pool(), priceUsd: "-1" }] },
    { pools: [{ ...pool(), liquidityUsd: "1".repeat(111) }] },
  ])("rejects ambiguous or incompatible input %j", (override) => {
    expect(() =>
      parseSnapshot(JSON.stringify({ ...snapshot(), ...override })),
    ).toThrow();
  });
  it("rejects malformed JSON and synthetic observations", () => {
    expect(() => parseSnapshot("<html>")).toThrow("有效 JSON");
    expect(() =>
      parseSnapshot(JSON.stringify(snapshot({ cacheState: "demo" }))),
    ).toThrow("模拟样本");
  });
});
describe("comparison semantics", () => {
  it("joins exact addresses even when pool names are equal", () => {
    const a = snapshot({ pools: [pool(POOL_A), pool(POOL_B)] });
    const b = snapshot({
      fetchedAt: later,
      pools: [{ ...pool(POOL_A), priceUsd: "1.5" }, pool(POOL_C)],
    });
    const result = compareSnapshots(a, b);
    expect([result.shared, result.added, result.absent]).toEqual([1, 1, 1]);
    expect(result.rows.find((r) => r.address === POOL_A)?.price).toEqual({
      kind: "value",
      percent: "50.0000",
      direction: 1,
    });
    expect(result.rows.find((r) => r.address === POOL_B)?.presence).toBe(
      "only_before",
    );
    expect(result.rows.find((r) => r.address === POOL_B)?.price.kind).toBe(
      "missing",
    );
  });
  it("rejects same-name different mint, provider changes and non-new observations", () => {
    const a = snapshot();
    expect(() =>
      compareSnapshots(a, snapshot({ mint: POOL_A, fetchedAt: later })),
    ).toThrow("mint");
    expect(() =>
      compareSnapshots(
        a,
        snapshot({ source: "CoinGecko API", fetchedAt: later }),
      ),
    ).toThrow("数据源");
    expect(() => compareSnapshots(a, snapshot())).toThrow("查询时间");
    expect(() =>
      compareSnapshots(a, snapshot({ fetchedAt: "2026-12-03T23:00:00Z" })),
    ).toThrow("查询时间");
  });
  it("does not treat missing values or zero denominators as price movements", () => {
    expect(change(null, "1")).toEqual({ kind: "missing" });
    expect(change("1", null)).toEqual({ kind: "missing" });
    expect(change("0.000", "1")).toEqual({ kind: "zero" });
    expect(changeLabel(change("1", "0"))).toBe("-100.0000%");
  });
  it("preserves changes above integer precision and below floating display precision", () => {
    expect(changeLabel(change("9007199254740992", "9007199254740993"))).toBe(
      "上涨不足 0.0001%",
    );
    expect(changeLabel(change("9007199254740993", "9007199254740992"))).toBe(
      "下跌不足 0.0001%",
    );
    expect(
      changeLabel(
        change(
          "0.000000000000000000000000000001",
          "0.000000000000000000000000000002",
        ),
      ),
    ).toBe("+100.0000%");
    expect(changeLabel(change("3", "4"))).toBe("+33.3333%");
    expect(changeLabel(change("6", "7"))).toBe("+16.6667%");
    expect(changeLabel(change("1.0000", "1"))).toBe("0.0000%");
  });
});
