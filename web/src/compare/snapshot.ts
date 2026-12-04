import { z } from "zod";
import { poolSchema, reportSchema, validMint } from "../model";

export const MAX_SNAPSHOT_BYTES = 1024 * 1024;
const nonnegative = z
  .string()
  .regex(/^\d+(\.\d+)?$/)
  .max(110)
  .nullable();
const importedPool = poolSchema.extend({
  address: z.string().refine(validMint),
  name: z.string().max(300),
  dex: z.string().max(100),
  priceUsd: nonnegative,
  liquidityUsd: nonnegative,
  volume24hUsd: nonnegative,
});

// Imports carry observations, not trusted RPC attestations. Omit mint evidence
// so an edited local file cannot create a verified-account badge.
const snapshotSchema = reportSchema
  .omit({ mintEvidence: true })
  .extend({
    schemaVersion: z.literal(1).optional(),
    network: z.literal("solana-mainnet").optional(),
    mint: z.string().refine(validMint),
    name: z.string().max(300),
    symbol: z.string().max(100),
    source: z.enum(["GeckoTerminal", "CoinGecko API"]),
    sourceUrl: z.string().max(200),
    pools: z.array(importedPool).max(20),
    warnings: z.array(z.string().max(500)).max(100),
    sampleLimit: z.literal(20),
  })
  .superRefine((report, context) => {
    if (
      new Set(report.pools.map((p) => p.address)).size !== report.pools.length
    )
      context.addIssue({ code: "custom", message: "duplicate pool addresses" });
  });
export type Snapshot = z.infer<typeof snapshotSchema>;
export type SnapshotPool = Snapshot["pools"][number];

export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("文件不是有效 JSON，请选择 PoolScope 导出的快照。");
  }
  const result = snapshotSchema.safeParse(raw);
  if (!result.success)
    throw new Error(
      "快照字段、网络、样本范围或池地址不符合要求；请检查是否为完整导出，以及是否含重复池地址。",
    );
  if (result.data.cacheState === "demo")
    throw new Error("模拟样本不能作为真实研究快照导入。");
  return result.data;
}
