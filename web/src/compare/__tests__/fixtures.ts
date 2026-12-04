import type { Snapshot, SnapshotPool } from "../snapshot";
import { EXAMPLE_MINT } from "../../model";
export const POOL_A = "11111111111111111111111111111111";
export const POOL_B = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const POOL_C = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
export function pool(address = POOL_A): SnapshotPool {
  return {
    address,
    name: "Controlled fixture",
    dex: "fixture",
    priceUsd: "1",
    liquidityUsd: "100",
    volume24hUsd: null,
    deviationPct: null,
    sharePct: null,
  };
}
export function snapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    mint: EXAMPLE_MINT,
    name: "Controlled fixture",
    symbol: "TEST",
    pools: [pool()],
    source: "GeckoTerminal",
    sourceUrl: "https://www.geckoterminal.com/",
    fetchedAt: "2026-12-04T00:00:00Z",
    cacheState: "live",
    referencePool: POOL_A,
    referencePrice: "1",
    totalLiquidity: "100",
    topSharePct: "100",
    maxDeviationPct: "0",
    warnings: [],
    sampleLimit: 20,
    ...overrides,
  };
}
