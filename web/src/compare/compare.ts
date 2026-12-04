import type { Snapshot, SnapshotPool } from "./snapshot";
import { change, type Change } from "./decimal";

export type PoolChange = {
  address: string;
  before?: SnapshotPool;
  after?: SnapshotPool;
  presence: "shared" | "only_after" | "only_before";
  price: Change;
  liquidity: Change;
};
export type Comparison = {
  rows: PoolChange[];
  shared: number;
  added: number;
  absent: number;
};

export function compareSnapshots(
  before: Snapshot,
  after: Snapshot,
): Comparison {
  if (before.mint !== after.mint)
    throw new Error("两份快照的 mint 不同，不能按代币名称合并比较。");
  if (before.source !== after.source)
    throw new Error("两份快照的数据源不同，请使用同一来源的导出。");
  if (Date.parse(after.fetchedAt) <= Date.parse(before.fetchedAt))
    throw new Error(
      "快照 B 的查询时间必须晚于 A；重复导出或缓存快照不能代表新的观测。",
    );
  const a = new Map(before.pools.map((p) => [p.address, p]));
  const b = new Map(after.pools.map((p) => [p.address, p]));
  const addresses = [
    ...b.keys(),
    ...[...a.keys()].filter((key) => !b.has(key)),
  ];
  const rows: PoolChange[] = addresses.map((address) => {
    const first = a.get(address),
      second = b.get(address);
    return {
      address,
      before: first,
      after: second,
      presence:
        first && second ? "shared" : second ? "only_after" : "only_before",
      price: change(first?.priceUsd ?? null, second?.priceUsd ?? null),
      liquidity: change(
        first?.liquidityUsd ?? null,
        second?.liquidityUsd ?? null,
      ),
    };
  });
  // First-page membership can change with indexer ranking or coverage. Absence
  // must never be interpreted as an onchain pool closure or a zero balance.
  return {
    rows,
    shared: rows.filter((r) => r.presence === "shared").length,
    added: rows.filter((r) => r.presence === "only_after").length,
    absent: rows.filter((r) => r.presence === "only_before").length,
  };
}
