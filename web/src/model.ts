import { z } from "zod";

export const EXAMPLE_MINT = "So11111111111111111111111111111111111111112";
const decimal = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/)
  .max(110)
  .nullable();
export const poolSchema = z.object({
  address: z.string(),
  name: z.string(),
  dex: z.string(),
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
  reason: z.string(),
  network: z.string(),
  genesisHash: z.string(),
  commitment: z.literal("finalized"),
  slot: z.number().int().nonnegative().safe().nullable(),
  checkedAt: z.iso.datetime(),
  owner: z.string(),
  program: z.string(),
  decimals: z.number().int().min(0).max(255).nullable(),
  supplyRaw: z.string().regex(/^\d+$/).nullable(),
  mintAuthority: z.string().nullable(),
  freezeAuthority: z.string().nullable(),
  extensions: z.array(z.string()),
});
export const reportSchema = z.object({
  mint: z.string(),
  symbol: z.string(),
  name: z.string(),
  pools: z.array(poolSchema).max(20),
  source: z.string(),
  sourceUrl: z.string(),
  fetchedAt: z.iso.datetime(),
  cacheState: z.enum(["live", "fresh", "stale", "demo"]),
  referencePool: z.string(),
  referencePrice: decimal,
  totalLiquidity: decimal,
  topSharePct: decimal,
  maxDeviationPct: decimal,
  warnings: z.array(z.string()),
  sampleLimit: z.number(),
  mintEvidence: mintEvidenceSchema.nullable(),
});
export type MintEvidence = z.infer<typeof mintEvidenceSchema>;
export type Report = z.infer<typeof reportSchema>;
export type Pool = z.infer<typeof poolSchema>;
export type Query = { mode: "live"; mint: string } | { mode: "demo" };

export function validMint(value: string): boolean {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return false;
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let n = 0n;
  for (const char of value) n = n * 58n + BigInt(alphabet.indexOf(char));
  let bytes = 0;
  while (n > 0n) {
    bytes++;
    n >>= 8n;
  }
  return bytes + (value.match(/^1*/)?.[0].length ?? 0) === 32;
}
