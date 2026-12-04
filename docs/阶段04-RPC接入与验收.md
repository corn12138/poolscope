# 阶段 04：Solana RPC 接入与链上验收

## 目标与实现边界

在现有 CoinGecko Pro 行情链路中完成真实主网账户核验，并提供可在部署环境重复执行的 RPC 验收命令。输入为服务端 HTTPS RPC 配置与公开 mint 地址；经过主网 genesis 校验、finalized 账户读取与严格解析，输出不含端点或密钥的账户证据。市场数据和 RPC 证据保持独立时间与失败状态。

修改范围：server/internal/chain 的协议与账户校验、独立 cmd/rpc-check 运维入口、必要测试及运行文档。优先保持现有 UI 契约；手写源文件控制在 300 行内。凭据仅留在本地 .env，端点可含密钥，错误、日志和导出不得包含端点。

## 验收条件

| 编号 | 用户操作或运行场景 | 预期反馈与通过标准 |
|---|---|---|
| R1 | 查询真实 Wrapped SOL mint | 完整主网 genesis 匹配；finalized slot、9 位精度和 Token Program 证据可见；有实际查询时间 |
| R2 | 查询官方 PYUSD Token-2022 mint | 基础 mint 已核验；精度、权限、扩展列表来自真实响应；界面明确扩展规则未审计 |
| R3 | 查询系统程序或持币账户 | 显示非 mint；不显示已撤销权限或 mint 成功标识 |
| R4 | RPC 超时、限流、无权限、错误网络或畸形响应 | 不误报成功/不存在；保留明确未知或网络不匹配；有效行情仍可展示 |
| R5 | 部署人员运行 RPC 检查命令 | 复用实际客户端；失败返回非零退出码；输出不含端点/密钥；结果可留档 |
| R6 | 在浏览器查看、导出和刷新 | UI 与接口证据一致；时间和 slot 可核对；刷新不会混用网络或上一请求 |
| R7 | 停止服务或取消请求 | RPC 受总超时约束；取消有效；关闭响应体；不泄漏 goroutine |
| R8 | 准备发布候选 | 单元/竞争检查通过；真实运行证据与模拟故障分开；密钥扫描通过 |

## 当前验证记录

2026-12-04 UTC：用户完成 Helius 登录后，本轮配置个人分析用途和 Free 方案，服务端 key 标记为 `poolscope-mainnet-server`。凭据只写入本地权限 0600 的 .env，未输出到聊天。正式配置使用 Helius mainnet；PublicNode 仅作诊断并曾通过 Wrapped SOL 验证，没有自动回退。


## 实际验收结果

| 条件 | 结果 | 证据与界限 |
|---|---|---|
| R1 | 通过 | 原生 API：Wrapped SOL，slot 477273451，Token Program，decimals 9；浏览器导出 slot 477273679，与页面一致 |
| R2 | 通过 | 官方 PYUSD，Token-2022，decimals 6，真实增发/冻结权限及 8 种扩展。浏览器明确标注扩展规则未审计 |
| R3 | 通过 | 系统程序地址真实返回 not_mint；页面无成功徽标、无“权限已撤销”；持币/多签类型由受控测试覆盖 |
| R4 | 通过，分层证据 | 401/403/429/503、畸形 JSON、错误 ID/协议版本、超大体、null、错误网络由自动化验证；临时实例配置不可达 RPC，真实浏览器显示超时/未知，CoinGecko 20 池行情仍可用 |
| R5 | 通过 | 原生与容器命令均通过 Wrapped SOL/PYUSD/系统程序三项；未知返回非零、配置错误返回 2；输出不含端点 |
| R6 | 通过 | 页面、导出同 slot/时间；PYUSD 手动刷新后更新到 slot 477275352，20 池仍可用；390px 视口整页宽 390，无扩展名导致的溢出 |
| R7 | 通过 | context 取消终止实际测试 HTTP 请求；RPC 共享 5 秒总预算，无重试；市场失败取消 RPC。测试没有把模拟故障称为供应商实测 |
| R8 | 通过 | 30 个 Go 具名测试及子用例、race/vet、29 项前端测试、格式/严格类型/构建、npm audit 通过；无手写 Go 源码超过 300 行。最终密钥扫描结果见交付记录 |

### 容器与运行环境

镜像 `poolscope:stage4`：`sha256:af77e3f348de124f83a316aad5d15823d269f8a28cafd049f4a13ef37385ff6a`。UID 10001、只读根、cap-drop ALL、no-new-privileges、128 MiB、1 CPU。容器内部 HTTP healthz、CoinGecko Pro + Helius 综合查询和 rpc-check 三项均通过。

这台 Mac 的 Docker Desktop 默认启动代理仍卡住。经现有 raw socket 启动后，主机 18090 端口仍返回空响应；只能宣称容器内部运行和外部供应商出口通过，不能宣称主机端口/公网入口通过。未重启 Desktop、修改全局代理或清理其他项目数据。验证容器和临时故障服务已移除；本地正式预览保留在 http://127.0.0.1:18087/ 。

### 凭据、配额和上线边界

Helius Free：当前页面确认 1,000,000 credits；官方文档列 10 RPC req/s。独立 API key 不等于独占节点或可用性 SLA。本地出口未固定，当前 key 未设置 IP 白名单；公网部署时使用独立 key 并按真实固定出口限制，禁止把浏览器域名限制当成服务端 IP 限制。依赖监测使用 rpc-check，进程 healthz 不承诺供应商可用。更换 key 后先验收、再撤销旧 key。

本轮只核验 RPC 返回的主网基础账户结构。没有审计 Token-2022 扩展规则、价格真实性、代币安全或池子储备；没有公开发布或提交参赛作品。

### 可复查材料

- `evidence/stage4-wsol.json`、`stage4-pyusd.json`、`stage4-system.json`：真实服务端报告。
- `evidence/stage4-browser-export.json`：真实浏览器下载；`stage4-browser-refresh.json`：刷新证据。
- `evidence/stage4-container.json`：包含三项容器检查及主机端口未通过记录。
- `evidence/stage4-controlled-rpc-failure.json`：明确标识受控 RPC 故障、真实行情仍可用。
- `screenshots/stage4-*.png`：真实主网、非 mint、移动布局和受控故障截图，均已查看。

### 官方依据

- [getAccountInfo](https://solana.com/developers/docs/rpc/http/getaccountinfo)：finalized、jsonParsed 和解析回退边界。
- [PYUSD 发行方主网地址](https://docs.paxos.com/guides/stablecoin/pyusd/mainnet)：验证地址身份，不按同名代币推断。
- [Helius 方案和配额](https://www.helius.dev/docs/billing/plans)：免费额度与 SLA 边界。
- [PublicNode 官方入口](https://solana.publicnode.com/)：仅用于诊断的公开端点来源。

交付扫描：CoinGecko key、Helius key 和完整私有 RPC URL 的精确值扫描为 0 命中；Gitleaks 发布候选扫描 0 发现。Git 排除 .env/.local/bin，前端构建产物无凭据，.env 权限为 0600。
