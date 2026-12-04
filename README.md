# PoolScope

A read-only Solana liquidity research tool for the Long Tail hackathon, Analytics, Data & Media track.

Input a token mint, compare its price across indexed pools, inspect liquidity concentration, and export a source-attributed snapshot. The reference is the deepest observed pool with a usable price. Price differences are not executable profits or an oracle price.

## 当前状态

池子比较、独立 mint 账户证据和本地快照对比已实现。赛事 API 申请已成功，官方 Analyst key 已配置在本地，CoinGecko Pro 已通过服务端、浏览器和真实导出验证。无凭据的干净 checkout 仍默认使用 GeckoTerminal 公共数据。Helius 独立服务端 key 已接入，Wrapped SOL、PYUSD Token-2022 和系统程序已通过真实主网核验。Superteam Talent 资料已创建，作品尚未提交。

本项目独立于 Dayxx 学习目录，所有新增代码位于 `hackathons/long-tail-2026/poolscope`。目标是有 2–3 年经验的 Web3 工程师能够解释、维护和部署的作品；当前不是已经通过生产上线验收的服务。

## Preview and review materials

Latest verified Preview: https://poolscope-dkhge1mba-cornpeters-projects.vercel.app/?lang=en — **READY / preview**, source commit `0c79817`, React/Vite + Go Services. Vercel Authentication is currently required. This is not yet an anonymously accessible submission demo or a full-application Production release.

Switch between English and 中文 in the header without losing query results or imported files. The homepage offers real PYUSD and Wrapped SOL examples; the synthetic demo remains explicitly labelled. Copy the full mint address from a result, or expand it for manual selection.

Read the [PYUSD case study](docs/PYUSD研究案例.md), [downloaded English research brief](docs/evidence/stage6-preview-pyusd-brief.md), and [three-minute demo script](docs/demo-script-en.md). The script is ready to record; it is not a published video.

```bash
python3 scripts/reproduce-brief.py docs/evidence/stage6-preview-pyusd.json
```

This independent Python 3 standard-library calculation uses Decimal rather than the UI's BigInt implementation. It requires no credentials or network. Evidence files are frozen, unsigned observations, not current market prices.

![English research workspace with real examples](docs/evidence/stage7-preview-home-en.png)
![Live bilingual research brief](docs/evidence/stage7-preview-result-en.png)
![390px English research brief](docs/evidence/stage7-preview-mobile-en.png)

## 本地启动

要求 Node.js 26、npm、Go 1.26。运行共享状态测试还需要 `redis-server` 和 `redis-cli`（macOS 可通过 `brew install redis` 安装）；测试自行启动独立 Unix socket 实例，不使用或修改现有 Redis。首次启动会安装前端依赖并构建页面。

```bash
cd '/Users/huangyuming/Desktop/createProjects/web3-学习营/hackathons/long-tail-2026/poolscope'
bash scripts/start.sh
```

看到 `listening` 后打开 http://127.0.0.1:18087 。点击“查询 Wrapped SOL”读取真实数据，点击“查看模拟样本”体验明确标识的合成样本。在启动终端按 **Ctrl+C** 停止；不要关闭其他项目的服务。

端口冲突时可用 `LISTEN_ADDR=127.0.0.1:18088 bash scripts/start.sh`；对应打开 18088。开发热更新：终端一在 `server` 下运行 `go run -buildvcs=false ./cmd/api`，终端二在 `web` 下运行 `npm run dev`，访问 http://127.0.0.1:15187 。

## 可复核研究简报

每次查询直接给出两个问题的证据：移除最大池后剩多少样本流动性，以及多少正价格严格偏离未加权中位数超过 10%。缺失值不补零，所有计算用 BigInt 保留十进制精度。点击“下载英文简报”获得结论、公式、原始池地址/数值、取回时间、署名和限制；无需新增 API 请求。10% 只是公开的筛查阈值，移除样本不是交易模拟，中位数不是公允价。

## 对比两次查询

1. 查询一个 mint，点击“导出快照”保存 A。
2. 等待至少 30 秒后手动重新查询；确认查询时间改变，再导出 B。上游索引值仍可能相同，这不是错误。
3. 点击“对比已导出快照”，展开“快照对比”，分别选择 A 和 B。文件只在当前页面读取，不上传也不持久化。

要求同一 mint、同一数据来源和相同样本范围，且 B 查询时间晚于 A。当前支持每份最多 20 池、1 MiB 的 JSON。差值使用 BigInt 十进制运算，最终百分比舍入到 4 位小数；缺失保持未知，零基线不计算。仅在一份样本出现不证明池子创建/关闭，流动性差值不等于净流入。导入文件没有签名，页面明确标为未校验真实性；导入文件的 RPC“已验证”字段不会变成可信徽标。

## How CoinGecko API is used

The provider queries `/onchain/networks/solana/tokens/{mint}/pools?include=base_token,quote_token,dex&page=1` using a server-side header. `DATA_PROVIDER=demo` uses the Demo host; `pro` uses the Pro host. No provider key is sent to the browser. The local default `public` explicitly uses GeckoTerminal's API v2 equivalent and is attributed as GeckoTerminal; it is never silently substituted after a CoinGecko failure.

For the hackathon key, create a Superteam Earn profile and complete https://tally.so/r/4arjxO . This is an API access application, not the final project submission. The local Pro integration has been verified with the issued Analyst key. Complimentary access ends on 2026-12-31; configure and verify deployment secrets separately before submitting.

复制 `.env.example` 为 `.env`，仅在本地编辑：

```dotenv
DATA_PROVIDER=pro
COINGECKO_API_KEY=replace_with_your_private_key
LISTEN_ADDR=127.0.0.1:18087
WEB_DIR=../web/dist
SOLANA_RPC_URL=https://mainnet.helius-rpc.com/?api-key=replace_with_your_private_rpc_key
```

重新运行启动脚本。`.env` 被 Git 和 Docker 排除，禁止把密钥写进 `VITE_*`、截图、仓库、录屏或聊天。未提供 key 的 Pro 配置会直接启动失败，不会自动降级到公共 API。

## How Solana is used

The product only queries the `solana` network. Mint addresses must decode to 32 bytes of Base58; this validates address syntax, not the existence or type of an onchain account. A pool's base/quote relationship must match the exact mint before its price is used. There are no wallet signing, custody or trade execution features. Market data comes from an indexer. An independent JSON-RPC check verifies the full mainnet genesis hash, then requests the mint account at finalized commitment and records its slot, timestamp, program, decimals, supply and authorities. Missing, blocked or malformed RPC responses remain unknown while usable market data stays visible. Token-2022 checks cover only base mint structure; extension rules and pool reserves are not independently verified.

The local service now uses an authorized Helius Free mainnet API key through `SOLANA_RPC_URL`. Wrapped SOL, PYUSD (Token-2022) and the system program passed real checks in the API, browser and container process. The default keyless public endpoint remains best-effort and was rejected by the local Go client. PublicNode also passed a diagnostic mint check; it is not an automatic fallback. URLs may include credentials and are never logged or exported. Helius Free provides account-scoped access and quotas, not a production uptime SLA. Configure and test secrets separately for each deployment.

## Engineering boundaries

- Go: `domain → provider / chain → service → httpapi`; React: validated API contract → cancellable hook → presentation.
- Prices remain decimal strings; comparison and ratios use `math/big.Rat`. Floating point is used only to format browser values/charts.
- Request identity is never a token symbol. Missing values stay null. Empty coverage does not mean nonexistent token or failed transaction.
- 30-second cache; up to 5-minute stale data only with explicit warnings and unchanged original timestamp. With Redis configured, all instances share atomic leases, at most 8 in-flight loads and a sliding 20-load/minute provider quota. Local keyless development retains a 128-entry in-memory cache and per-process quotas.
- Market upstream 8-second timeout and 2 MiB response cap; independent RPC 5-second total budget and 1 MiB response cap; no automatic retry. UI 12-second timeout, abort on change/unmount, generation guard for late responses.
- Shared ingress limits: 60 API requests/minute per IPv4 or IPv6 /64, and 300/minute globally. Client identities use HMAC, expire after the window and are never logged. Only Vercel runtime trusts its canonical X-Vercel-Forwarded-For header; missing or malformed identities are rejected. Redis failures fail closed with HTTP 503; no fallback to per-process cloud quotas.
- Each individual RPC call reserves a shared 8-call/second budget. Exhaustion or Redis failure preserves `unknown` chain evidence. Cache ownership expires after 10 seconds; old owners cannot overwrite successor snapshots. Failed loads have a 5-second cooldown and are not retried automatically.
- Only the first 20 indexed pools are sampled. Total pool reserve is not a mint's own tradeable depth. Concentration and price deviations are snapshot observations, with fee/slippage/time/coverage limitations.

## Verification

```bash
bash scripts/check.sh
```

Includes Go vet/race tests, real Redis cross-instance/lease/quota tests, TypeScript checking, frontend lifecycle/contract tests, production build, formatting and npm audit. It does not assert that a live credential, remote CI or production deployment passed. See `docs/阶段05-Preview缓存与限流.md` for shared-state and deployment evidence, `docs/阶段04-RPC接入与验收.md` for RPC evidence, and `docs/阶段03-快照对比.md` for snapshot comparison. Earlier records retain their historical scope.

## RPC deployment check

```bash
bash scripts/check-rpc.sh
```

Reads the same local `.env` as `start.sh`, builds `bin/rpc-check`, then checks Wrapped SOL, the [issuer-confirmed PYUSD mint](https://docs.paxos.com/guides/stablecoin/pyusd/mainnet) and the system program. Each JSON line contains address, expected status, pass/fail, elapsed time and the actual RPC evidence. Exit 0 means all observations matched; exit 1 means a query/result gate failed; exit 2 means invalid configuration/arguments. No RPC endpoint or key is printed. Unknown is always a failed gate.

Run inside an existing container with `docker exec poolscope-local ./rpc-check`; add `-mint ADDRESS -expect not_mint` to test a non-mint account. These are bounded read-only calls. A successful observation is not a continuous availability guarantee or a token safety audit.

The [Helius Free plan](https://www.helius.dev/docs/billing/plans) currently offers 1M monthly credits and 10 RPC requests/second. Redis mode reserves an 8-call/second shared RPC quota; each report can make two RPC calls. All deployments using the same provider credentials must share the Redis namespace. Inspect provider usage rather than assuming request counts equal credits. Use a separate server key, a secret store, and an IP allowlist once fixed egress is known. Local development has no fixed egress allowlist. For rotation, validate the new key with this check, restart/redeploy, verify the UI/export, then revoke the previous key. Keep `/healthz` as liveness; run external dependency checks separately.

## Vercel Preview

`vercel.json` builds Vite and Go as two Services behind one origin. `/api/*` and `/healthz` route to Go; assets and SPA routes go to Vite. The server honors `PORT`. Vercel Services and the native Go runtime are currently Beta.

Preview-only server configuration:

- `DATA_PROVIDER=pro`, `COINGECKO_API_KEY`, `SOLANA_RPC_URL`.
- `SHARED_NAMESPACE=poolscope-preview` and a random `IP_HASH_SECRET` of at least 32 bytes.
- Native Upstash integration: `KV_REST_API_URL` and `KV_REST_API_TOKEN` (automatically injected as Secrets). Standalone Upstash may use the `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` pair instead.

Keep every secret out of `VITE_*`. Vercel startup rejects missing shared-state configuration. Configure credentials through protected stdin or the dashboard; `.env`, `.local`, build artifacts and evidence are excluded by `.vercelignore`.

```bash
npx vercel@68.6.0 deploy --environment preview --scope cornpeters-projects --project poolscope --yes
```

The explicitly approved first-deployment initialization is complete: a static placeholder only, without application APIs or secrets, and no domain assignment. The full application is deployed to Preview, not Production. Verified stage 05 Preview: https://poolscope-16rebk4gk-cornpeters-projects.vercel.app/ (Vercel Authentication required). Use `vercel curl <exact-preview-url>/healthz` for protected Preview tests; do not disable Deployment Protection. The shared Free Redis database has 500,000 commands/month and 250 MB storage, with eviction disabled so quota/lease keys cannot disappear under memory pressure. Free quota exhaustion produces unavailable responses, not paid upgrades or unbounded upstream traffic.

## Deployment

```bash
docker build -t poolscope:local .
docker run --rm --name poolscope-local --read-only -p 127.0.0.1:18087:8080 --env-file .env \
  -e LISTEN_ADDR=0.0.0.0:8080 -e WEB_DIR=/app/web/dist poolscope:local
```

The runtime runs as a non-root user. `/healthz` is process liveness, not external-provider readiness. Logs contain request ID, method, HTTP status, duration and cache decisions, not keys or provider error bodies. Multiple replicas require the same Redis namespace and quotas. Public production release additionally needs monitoring, capacity budgets, restart/rollback validation and credential rotation. The stage 04 image passed non-root/read-only internal HTTP and real Helius checks; local Docker host forwarding was not verified. Stage 05 targets native Vercel Services, independently of local Docker networking.

## Hackathon build scope

PoolScope was built as a separate hackathon project from 4 December 2026, outside the Dayxx learning exercises. The new work includes the Go provider and mainnet mint-verification pipeline, research dashboard, exact-decimal snapshot comparison, distributed cache/quotas, protected Vercel Preview, and reproducible research-brief export. Repository commits document the build; no training exercise is represented as production employment.

## Submission

Official track: https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/

Deadline: 2026-12-15 23:59 UTC (18:59 America/New_York; 07:59 on 16 December in Beijing). Internal target: 14 December at 07:00 America/New_York (20:00 Beijing), subject to completing release materials and final submission authorization. Submission needs a working demo, public repository, README, 2–4 screenshots, an accessible video up to 3 minutes, API and Solana usage descriptions, attribution and the required public post. No submission has been made. `docs/项目与验收.md` contains the scope and acceptance matrix; `docs/架构与下一阶段.md` records tradeoffs and remaining gates.
