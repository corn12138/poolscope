import { z } from "zod";

export { EXAMPLE_MINT, validMint } from "./address";
const decimal = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/)
  .max(110)
  .nullable();
export const poolSchema = z.object({
  address: z.string().max(44),
  name: z.string().max(300),
  dex: z.string().max(100),
  priceUsd: decimal,
  liquidityUsd: decimal,
  volume24hUsd: decimal,
  deviationPct: decimal,
  sharePct: decimal,
});
export const mintEvidenceSchema = z.object({
  status: z.enum([
    "verified",
    "not_mint",
    "not_found",
    "uninitialized",
    "unknown",
    "network_mismatch",
  ]),
  reason: z.string().max(500),
  network: z.string().max(100),
  genesisHash: z.string().max(44),
  commitment: z.literal("finalized"),
  slot: z.number().int().nonnegative().safe().nullable(),
  checkedAt: z.iso.datetime(),
  owner: z.string().max(44),
  program: z.string().max(100),
  decimals: z.number().int().min(0).max(255).nullable(),
  supplyRaw: z.string().max(20).regex(/^\d+$/).nullable(),
  mintAuthority: z.string().max(44).nullable(),
  freezeAuthority: z.string().max(44).nullable(),
  extensions: z.array(z.string().max(100)).max(64),
});
export const reportSchema = z.object({
  mint: z.string().max(44),
  symbol: z.string().max(100),
  name: z.string().max(300),
  pools: z.array(poolSchema).max(20),
  source: z.string().max(100),
  sourceUrl: z.string().max(200),
  fetchedAt: z.iso.datetime(),
  cacheState: z.enum(["live", "fresh", "stale", "demo"]),
  referencePool: z.string().max(44),
  referencePrice: decimal,
  totalLiquidity: decimal,
  topSharePct: decimal,
  maxDeviationPct: decimal,
  warnings: z.array(z.string().max(500)).max(100),
  sampleLimit: z.literal(20),
  mintEvidence: mintEvidenceSchema.nullable(),
});
export type MintEvidence = z.infer<typeof mintEvidenceSchema>;
export type Report = z.infer<typeof reportSchema>;
export type Pool = z.infer<typeof poolSchema>;
export type Query = { mode: "live"; mint: string } | { mode: "demo" };
