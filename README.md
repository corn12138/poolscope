# PoolScope

A read-only Solana liquidity research tool for the Long Tail hackathon, Analytics, Data & Media track.

Input a token mint, compare its price across indexed pools, inspect liquidity concentration, and export a source-attributed snapshot. The reference is the deepest observed pool with a usable price. Price differences are not executable profits or an oracle price.

## 当前状态

池子比较、独立 mint 账户证据和本地快照对比已实现。赛事 API 申请已成功，官方 Analyst key 已配置在本地，CoinGecko Pro 已通过服务端、浏览器和真实导出验证。无凭据的干净 checkout 仍默认使用 GeckoTerminal 公共数据。Superteam Talent 资料已创建，作品尚未提交。

本项目独立于 Dayxx 学习目录，所有新增代码位于 `hackathons/long-tail-2026/poolscope`。目标是有 2–3 年经验的 Web3 工程师能够解释、维护和部署的作品；当前不是已经通过生产上线验收的服务。

## 本地启动

要求 Node.js 26、npm、Go 1.26。首次启动会安装前端依赖并构建页面。

```bash
cd '/Users/huangyuming/Desktop/createProjects/web3-学习营/hackathons/long-tail-2026/poolscope'
bash scripts/start.sh
```

看到 `listening` 后打开 http://127.0.0.1:18087 。点击“查询 Wrapped SOL”读取真实数据，点击“查看模拟样本”体验明确标识的合成样本。在启动终端按 **Ctrl+C** 停止；不要关闭其他项目的服务。

端口冲突时可用 `LISTEN_ADDR=127.0.0.1:18088 bash scripts/start.sh`；对应打开 18088。开发热更新：终端一在 `server` 下运行 `go run -buildvcs=false ./cmd/api`，终端二在 `web` 下运行 `npm run dev`，访问 http://127.0.0.1:15187 。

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
SOLANA_RPC_URL=https://api.mainnet.solana.com
```

重新运行启动脚本。`.env` 被 Git 和 Docker 排除，禁止把密钥写进 `VITE_*`、截图、仓库、录屏或聊天。未提供 key 的 Pro 配置会直接启动失败，不会自动降级到公共 API。

## How Solana is used

The product only queries the `solana` network. Mint addresses must decode to 32 bytes of Base58; this validates address syntax, not the existence or type of an onchain account. A pool's base/quote relationship must match the exact mint before its price is used. There are no wallet signing, custody or trade execution features. Market data comes from an indexer. An independent JSON-RPC check verifies the full mainnet genesis hash, then requests the mint account at finalized commitment and records its slot, timestamp, program, decimals, supply and authorities. Missing, blocked or malformed RPC responses remain unknown while usable market data stays visible. Token-2022 checks cover only base mint structure; extension rules and pool reserves are not independently verified.

The default public Solana RPC is best-effort: the current local Go runtime received HTTP 403 from that endpoint. Configure an authorized dedicated HTTPS RPC through `SOLANA_RPC_URL` for deployment and re-verify a real mint. URLs may include private credentials; never log or export them. No automatic RPC failover is performed.

## Engineering boundaries

- Go: `domain → provider / chain → service → httpapi`; React: validated API contract → cancellable hook → presentation.
- Prices remain decimal strings; comparison and ratios use `math/big.Rat`. Floating point is used only to format browser values/charts.
- Request identity is never a token symbol. Missing values stay null. Empty coverage does not mean nonexistent token or failed transaction.
- 30-second cache; up to 5-minute stale data only with explicit warnings and unchanged original timestamp. 128-entry cap, 8 in-flight loads, shared same-mint requests, 20 upstream calls/minute/process.
- Market upstream 8-second timeout and 2 MiB response cap; independent RPC 5-second total budget and 1 MiB response cap; no automatic retry. UI 12-second timeout, abort on change/unmount, generation guard for late responses.
- Per-peer 60 API requests/minute; untrusted forwarded headers are ignored. Behind a reverse proxy these requests share a quota. Before public launch configure ingress limits, TLS and a distributed quota if using multiple replicas.
- Only the first 20 indexed pools are sampled. Total pool reserve is not a mint's own tradeable depth. Concentration and price deviations are snapshot observations, with fee/slippage/time/coverage limitations.

## Verification

```bash
bash scripts/check.sh
```

Includes Go vet/race tests, TypeScript checking, frontend lifecycle/contract tests, production build, formatting and npm audit. It does not assert that a live credential, remote CI or production deployment passed. See `docs/阶段03-快照对比.md` for current evidence; stage 01/02 records retain their historical scope.

## Deployment

```bash
docker build -t poolscope:local .
docker run --rm --name poolscope-local --read-only -p 127.0.0.1:18087:8080 --env-file .env \
  -e LISTEN_ADDR=0.0.0.0:8080 -e WEB_DIR=/app/web/dist poolscope:local
```

The runtime runs as a non-root user. `/healthz` is a process liveness endpoint, not a promise that the external provider is available. Logs contain request ID, method, HTTP status and duration, not keys or provider error bodies. Use a single replica until shared caching/quotas are introduced. Public deployment additionally needs TLS ingress, monitoring, budgets, restart/rollback validation and credential rotation. Docker build and local non-root/read-only runtime checks passed (see `docs/阶段02-链上证据.md`). On this Mac, the Docker Desktop start proxy stalled; the test container was started through the existing Engine raw socket. Cloud deployment and the Desktop proxy itself remain unverified. Docker build and cloud deployment are separate verification gates.

## Submission

Official track: https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/

Deadline: 2026-12-15 23:59 UTC. Submission needs a working demo, public repository, README, 2–4 screenshots, an accessible video up to 3 minutes, API and Solana usage descriptions, attribution and the required public post. No submission has been made. `docs/项目与验收.md` contains the scope and acceptance matrix; `docs/架构与下一阶段.md` records tradeoffs and remaining gates.
