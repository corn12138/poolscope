# 阶段 05：Vercel Preview 与共享状态

目标：React/Vite 与 Go API 作为同一 Vercel Services Preview 部署，使用独立的免费 Upstash Redis。Services 和原生 Go 运行时目前为 Beta；完整应用只部署 Preview；经用户明确同意，仅用无功能静态占位页完成首次 Production 初始化。

## 开工前验收条件

| 用户操作或故障 | 预期反馈 | 通过依据 |
| --- | --- | --- |
| 打开 Preview，查询 WSOL/PYUSD | 同源 API 返回真实 CoinGecko 行情与 Helius finalized mint 证据 | Preview 页面、HTTP 返回与部署 READY 状态 |
| 30 秒内再次查询相同 mint | fresh，原始 fetchedAt 不变，不重复调用上游 | 两个独立实例共用 Redis 的调用计数测试 |
| 同时查询同一个冷 mint | 只允许一个持有租约的加载者访问上游，其他请求有界等待 | 真实 Redis Lua 并发测试及调用计数 |
| 查询过多或切换多个 mint | 所有实例共用每分钟 20 次加载、最多 8 个并发加载；每 IP 60 次 API 请求/分钟、全局 300 次/分钟；每个 RPC 调用共享 8 次/秒额度 | Redis 原子滑动窗口测试；HTTP 429 与 Retry-After；RPC 限额下证据为 unknown |
| 上游失败且旧行情年龄不超过 5 分钟 | stale 和旧数据提示，时间戳不变 | 故障测试及前端交互 |
| Redis 不可用或响应不明 | HTTP 503，停止新增上游调用；不得退化为各实例独立配额 | 断连、超时及无上游调用断言 |
| 加载者退出或租约过期 | 锁自动过期，旧加载者无法覆盖新数据；失败有短暂冷却 | 租约过期和所有权验证测试 |
| 部署凭据或代理配置有误 | 云端缺少共享状态配置时启动失败；仅使用 Vercel 的 X-Vercel-Forwarded-For 作为客户端 IP，缺失或畸形则拒绝 | 配置、伪造转发头测试及真实 Preview 查询 |
| 检查静态文件、Git 与日志 | 无 API key、Redis token、原始客户端 IP；环境变量仅服务端使用 | 上传清单、构建产物和变更扫描 |

## 数据流与边界

请求 → 安全头/请求 ID → 共享入口限流 → mint 校验 → Redis 缓存与原子租约/配额 → 行情和链上核验 → 分析 → 持有租约时写入缓存 → HTTP 响应。

- 缓存键包含 schema、Solana mainnet、供应商模式与 mint；共享配额命名空间不随 Preview URL 改变。
- Redis 命令有超时、响应体大小上限和错误脱敏；不自动重试结果不明的变更。
- Redis 保留租约、时间窗口及缓存 TTL；限流客户端标识使用 HMAC，不存原始 IP。
- 本地未配置 Redis 时保留原来的单进程开发模式，Vercel 必须配置共享模式。
- 主要变更：`internal/shared`（Redis REST/Lua）、`internal/service`（共享编排）、`internal/httpapi`（入口策略）、`cmd/api`（配置）、Vercel 配置与验证脚本。文件按职责拆分，目标不超过 300 行。

## 实测结果

2026-12-04：

- Vercel 团队 `cornpeters-projects` 的 `poolscope` 完整 Preview 已 READY： https://poolscope-16rebk4gk-cornpeters-projects.vercel.app/ ，源提交 `439b45a`，target=preview。应用未发布 Production。
- 独立 Upstash `poolscope-preview` 已创建，Free、iad1、250 MB、500,000 commands/月，Eviction=False、Prod Pack=False。已仅连接 Preview，凭据为 Secret。
- CoinGecko Pro、Helius、IP HMAC secret、共享命名空间已配置到 Preview；原本的本地 `.env` 未覆盖。秘密通过受保护的 stdin 或平台集成写入。
- Go race 测试通过，包含真实 Redis 的跨实例请求合并、并发 8、滚动 20 次/分钟加载额度、入口 60/300、RPC 8/秒、租约失效与 fencing、失败冷却、stale/过期、损坏/未来缓存、取消及 Redis 故障关闭。Go vet 通过。29 项前端测试、格式检查、TypeScript/生产构建及 npm audit 通过（0 vulnerabilities）。
- 真实 Upstash REST + CoinGecko + Helius：WSOL live 查询 2365 ms，立即再次查询 fresh 724 ms，两个响应 fetchedAt 相同且链上证据 verified。原始响应保存在 `evidence/stage5-local-upstash.json`。这是本机网络观测，不是云端延迟承诺。
- 实测一次 Redis 连接超过 1500 ms：返回 `SHARED_UNAVAILABLE` / HTTP 503，未加载上游；独立手动查询恢复后正常返回。没有自动重发变更。
- 真实 HTTP 限流：连续 61 个请求（此前窗口内已有请求），57 个 200、4 个 429；全部有 request ID，429 带 Retry-After=60。伪造转发 IP 未绕过限额，详见 `evidence/stage5-http-limit.json`。
- 本地共享模式截图保留在 `evidence/stage5-local-shared.png`。Preview 已实际展示 WSOL/PYUSD 的 CoinGecko 数据、主网 finalized mint 核验，并点击导出 JSON；见 `stage5-preview-success.png`、`stage5-preview-pyusd.json` 和 `stage5-preview-export.json`。
- Preview 同 mint 的 8 次并发查询均 HTTP 200 / fresh，原 fetchedAt 一致；本次是热缓存验证，不宣称云端冷缓存跨实例测试。冷请求合并由真实 Redis 多实例测试证明。
- Preview 入口限流：62 个请求中 59 个 200、3 个 429（窗口内已有请求），429 带 Retry-After=60 和请求 ID；伪造转发头未绕过限流。浏览器实际显示一分钟后重试。证据 `stage5-preview-limit.json`、`stage5-preview-rate-limit.png`。
- 在独立临时 Preview 上使用仅该部署的无效 Redis 端点，实际 HTTP 503 / SHARED_UNAVAILABLE，浏览器显示共享限流不可用；日志中无上游缓存加载。测试部署已删除，项目环境变量未更改。见 `stage5-preview-redis-failure.json/png`。
- 对真实 WSOL 缓存注入 15 秒 TTL 的受控上游失败标记，HTTP 200 / stale，时间仍为 08:11:04.596268253Z；实际浏览器显示旧数据，未伪造快照内容。标记自动到期，后续真实查询恢复 live / verified。它验证故障分支，不代表 CoinGecko 真实发生故障。见 `stage5-preview-stale.json/png`。
- Vercel dry-run 排除了 `.env`、`.env.local`、`.local`、`.git`、`.vercel`、文档及本地构建产物；源文件与前端产物未发现本项目真实 key。

首次初始化已获用户批准并完成：占位部署 `dpl_6iYDp4Srnnq1UcaYnt18LMyWpuQ8` 仅静态 HTML/config、无 API/密钥，使用 --skip-domain，productionUrl=null。完整应用仍在受 Vercel Authentication 保护的 Preview；评委免登录入口尚未发布。

免费资源不等于生产 SLA。正式公开前仍需容量、月度配额监控/告警、供应商授权有效期、回滚与正式上线运行保障评估。CoinGecko 赛事授权至 2026-12-31；不自动升级付费资源。
