# PoolScope

**A stable price can hide concentrated liquidity. Make the evidence visible.**

PoolScope is a read-only Solana research workspace for the Long Tail hackathon,
**Analytics, Data & Media** track. It turns CoinGecko pool observations into a
source-attributed research brief that another person can reproduce.

[Live workspace](https://poolscope-umber.vercel.app/?lang=en) ·
[中文](https://poolscope-umber.vercel.app/?lang=zh) ·
[Watch the demo](https://poolscope-umber.vercel.app/demo/) ·
[Three-minute reviewer guide](docs/reviewer-guide.md) ·
[Verification workflow](https://github.com/corn12138/poolscope/actions/workflows/ci.yml)

The public workspace and **2:11 narrated video** are accessible without login. See the [current verification](docs/阶段09-性能安全与交互.md)
and [video release record](docs/阶段08-公开交付.md)
for deployment, anonymous access, video and CI evidence. Publication is separate
from the final hackathon submission.

## The research question

When a token has similar prices across multiple pools, is its liquidity actually
spread out? Try **PYUSD**. The result separates price agreement from dependence on
one large pool. No wallet connection, account or trading action is required.

1. Open the English workspace and choose **Query PYUSD**.
2. Read the research brief: sample coverage, remaining known liquidity after
   removing the largest pool observation, and the disclosed price screen.
3. Inspect source links, formulas and the independent finalized mint check.
4. Export the JSON and English Markdown. Recompute the claims offline, or compare
   two exported observations locally.

![English research workspace](docs/evidence/stage9-public-home.png)
![Evidence-backed research brief](docs/evidence/stage9-public-research.png)
![Mobile research brief](docs/evidence/stage9-public-mobile.png)

## Why this is useful

- **A question, not an opaque score.** Removing the largest observed pool exposes
  sample dependence; an unweighted median screen shows price disagreement.
- **A verifiable claim.** Each brief carries source, retrieval time, pool addresses,
  raw decimal values, coverage, formulas and interpretation limits.
- **An independent check.** Solana RPC verifies the network and mint account;
  it does not turn indexer prices into verified reserves or a safety rating.
- **Research that travels.** Export Markdown for a report and JSON for independent
  reproduction. Snapshot comparison does not upload the files.

## Run locally

Requirements: Node.js 26, npm, Go 1.26. Redis is required only for the shared-state
test suite. On macOS: `brew install redis`; on Ubuntu: install `redis-server` and
`redis-tools`. Tests start an isolated Unix-socket Redis and leave existing services alone.

```bash
git clone https://github.com/corn12138/poolscope.git
cd poolscope
cp .env.example .env
bash scripts/start.sh
```

Open **http://127.0.0.1:18087**. Stop with **Ctrl+C** in that terminal.
The default uses the public GeckoTerminal API without a credential. Public RPC
can reject traffic; the interface then shows **unknown** mint evidence while
usable market observations remain visible. **Synthetic demo** is explicitly
labelled and needs no provider credentials.

For live CoinGecko/Helius data, edit only the ignored `.env`:

```dotenv
DATA_PROVIDER=pro
COINGECKO_API_KEY=your_server_only_key
SOLANA_RPC_URL=https://mainnet.helius-rpc.com/?api-key=your_server_only_rpc_key
```

Keep the other template fields. Never use `VITE_*` for a secret. An invalid Pro
configuration fails instead of silently changing data sources. See
[中文启动说明](docs/setup-zh.md) and [security boundaries](SECURITY.md).

## Reproduce a finding without keys or network

```bash
python3 scripts/reproduce-brief.py docs/evidence/stage7-preview-pyusd.json
```

This Python standard-library calculation uses `Decimal`, independently of the
UI's `BigInt` arithmetic. The JSON is a frozen, unsigned observation, not a current
quote. Use your newly exported JSON as the argument to verify your own result.

Compare two exports from the same mint, provider and sample scope, with B newer
than A. The interface preserves missing values and zero-baseline uncertainty.
A pool entering or leaving a first-page sample does not prove creation or closure;
liquidity changes are not net capital flows. Imported RPC fields cannot create a
trusted verification badge.

## How CoinGecko API is used

The Go provider calls:

```text
/onchain/networks/solana/tokens/{mint}/pools?include=base_token,quote_token,dex&page=1
```

`DATA_PROVIDER=pro` uses `pro-api.coingecko.com/api/v3` and the server-only
`x-cg-pro-api-key` header. `demo` uses the CoinGecko Demo host and header.
`public` uses GeckoTerminal API v2 and is explicitly attributed as GeckoTerminal.
There is no silent fallback between providers. CoinGecko observations are central
to the pool comparison, concentration analysis, price screen, exports and case study.

We sample only the first **20 indexed pools**. Prices are decimal strings;
the Go service uses `math/big.Rat` for exact calculations. The reference price
comes from the deepest observed pool with a usable target-token price. It is
neither an oracle nor an executable quote.

CoinGecko data is attributed in the workspace and exports, with source links.
Hackathon Analyst access ends **31 December 2026**. The public service remains
subject to provider availability and free-tier capacity.

## How Solana is used

Every market request targets Solana. Addresses must decode to 32 bytes of Base58;
token symbols are never used as identity. The pool base/quote relationship must
match the exact mint before a price is accepted.

Independently, the Go RPC client checks the full mainnet genesis hash and queries
the mint at **finalized** commitment. It records the slot, account program,
decimals, supply and authorities. Timeouts or blocked responses remain **unknown**.
For Token-2022, only base mint structure is checked: extensions and pool reserves
are not audited. No signing, custody or trade execution is included.

## Architecture and operational boundaries

```mermaid
flowchart LR
    A[React / TypeScript] -->|same-origin API| B[Go service]
    B --> C[Shared Redis cache and quotas]
    B --> D[CoinGecko indexed pools]
    B --> E[Solana mainnet RPC]
    A --> F[Local JSON / Markdown export]
    F --> G[Independent Python reproduction]
```

- **30-second shared cache**, up to 5-minute stale observations with original
  timestamps and explicit warnings. No automatic retry loops.
- Shared upstream budget: **20 loads/minute**, 8 in-flight loads, and **8 RPC
  calls/second**. Public demo and Preview share one namespace to protect the
  same provider credentials.
- Ingress: 60 requests/minute per IPv4 or IPv6 /64, 300/minute globally. Identities
  are short-lived HMACs. Only Vercel's canonical client-IP header is trusted there.
- Redis failure returns 503 instead of falling back to per-instance cloud limits.
  Expiring ownership leases prevent old loads overwriting newer observations.
- Bounded response sizes and timeouts; client JSON streams stop at 256 KiB, and
  provider display metadata is bounded before caching. Keys, private RPC endpoints
  and upstream error bodies are not exported.
- Query cancellation preserves an unknown outcome. A 429 retry countdown applies
  to every query entry point and never triggers an automatic retry.
- Response validation loads alongside the first API request; comparison code loads
  only when its panel is opened. CI enforces the initial JavaScript size budget.

Vercel Services hosts Vite and Go on one origin. Secrets belong to server-side
Production/Preview environment variables. Free-tier dependencies have no uptime
SLA; this is a public hackathon demonstration, not a guaranteed trading service.

## Verify

```bash
npm --prefix web ci
bash scripts/check.sh
```

The suite includes Go vet/race, real Redis cross-instance/lease/quota tests,
frontend contract/lifecycle tests, formatting, TypeScript, production build,
90 KiB gzip initial-JavaScript budget and
npm audit. GitHub Actions also builds the container and scans Git history for
secrets, without receiving provider keys. Actions are pinned to commit hashes.

Docker alternative:

```bash
docker build -t poolscope:local .
docker run --rm --read-only -p 127.0.0.1:18087:8080 --env-file .env \
  -e LISTEN_ADDR=0.0.0.0:8080 -e WEB_DIR=/app/web/dist poolscope:local
```

The runtime is non-root. `/healthz` means process liveness, not upstream readiness.
For bounded live mint checks with your own configured RPC, run
`bash scripts/check-rpc.sh`. It prints only evidence, never the endpoint/key.

## Build and submission

Built as an independent hackathon project from **4 December 2026**, outside the
Dayxx learning exercises. The Go data/RPC pipeline, bilingual workspace, exact
comparison, reproducible brief and distributed quotas were implemented for this
entry. Historical stage documents preserve their verification scope.

Official track: [Analytics, Data & Media](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/).
Deadline: **15 December 2026, 23:59 UTC**. Target submission: 14 December.
Public release materials are separate from the final Superteam submission.

MIT-licensed source. Provider data retains its own attribution and terms.
