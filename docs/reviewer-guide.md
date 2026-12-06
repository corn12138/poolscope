# PoolScope — a three-minute reviewer route

**Question:** can prices agree while liquidity still depends on one pool?

- [Open the live workspace](https://poolscope-umber.vercel.app/?lang=en)
- [Watch the 2:11 narrated walkthrough](https://poolscope-umber.vercel.app/demo/)
- [Read the source](https://github.com/corn12138/poolscope)

No account, wallet, signature or API key is needed for the public demo.

## 0:00–0:45 · Ask the question

Choose **Query PYUSD**. This makes a real CoinGecko/Solana request; values may
change from the recording. Read the timestamp and coverage first. The brief shows
how much *known sample liquidity* remains when the largest pool observation is
excluded, alongside an unweighted median price screen.

If an upstream service is unavailable, use the video and its recorded JSON to
review the completed workflow. The separately labelled **Synthetic demo** is
only an interaction fixture, not a substitute for live market evidence.

## 0:45–1:30 · Challenge the finding

Expand **Calculation method and limits**. Check the pool address, numerator,
denominator and raw decimal strings. Open the source pool link. Inspect the
independent finalized mint evidence and its slot.

- Excluding one observation is not a withdrawal simulation or tradeable depth.
- First-page coverage is at most 20 indexed pools, not the whole market.
- Mint base-structure verification does not verify reserves, price or asset safety.
- Missing observations remain unknown, and a timeout remains an unknown result.

## 1:30–2:15 · Take the evidence away

Choose **Export JSON** and **Download English brief**. Both describe the displayed
observation; the export timestamp is separate from its retrieval timestamp.
Run the independent Python implementation without credentials or network:

```bash
python3 scripts/reproduce-brief.py your-export.json
```

For the exact frozen recording, use:

```bash
python3 scripts/reproduce-brief.py web/public/demo/sample.json
```

Compare the output with the matching brief and
[`web/public/demo/recomputed.json`](../web/public/demo/recomputed.json).
Do not compare a new live query with the recording's historical numbers.

## 2:15–3:00 · Compare observations

Open **Compare saved snapshots**. Select an earlier export A and a later export B
from the same mint/provider. Queries served from the same cache timestamp are
not a second observation; wait past the 30-second cache window and query again.
The comparison matches exact pool addresses and shows missing/zero baselines.
Files stay in the browser. Closing the panel or changing language preserves them.
Imported files are unsigned and cannot create a trusted RPC-verification badge.

A pool entering or leaving this first-page sample is a change of sample coverage,
not proof of pool creation/closure. A liquidity delta is not a measured fund flow.

## Engineering evidence

- [Current performance/security/interaction review](阶段09-性能安全与交互.md)
- [Public release verification](阶段08-公开交付.md)
- [CI](https://github.com/corn12138/poolscope/actions/workflows/ci.yml): Go race tests,
  real Redis quota/lease tests, frontend tests, build, bundle budget and secret scan.
- [Security boundaries](../SECURITY.md): server-only keys, bounded responses,
  redirect rejection, shared quotas and explicit uncertainty.

CoinGecko API provides the central observations; Solana RPC independently checks
the network and mint. No opaque AI score or claim of independent reserve auditing
is used. The public app runs on free-tier capacity and has no uptime SLA.
