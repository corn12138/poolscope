// Original API and imported-file messages remain intact in exported evidence.
// This dictionary changes presentation only; it never infers a chain outcome.
export const runtimeMessages: Record<string, string> = {
  "页面资源加载失败，请重新加载页面后再试。当前结果和已导入文件将清空。":
    "Page resources could not load. Reload the page to try again. Current results and imported files will be cleared.",
  "如果重试仍失败，请重新加载页面。当前结果和已导入文件将清空。":
    "If retrying still fails, reload the page. Current results and imported files will be cleared.",
  重新加载页面: "Reload page",
  停止等待: "Stop waiting",
  已停止等待: "Stopped waiting",
  "结果未知；服务器可能已完成查询。你可以手动重新查询。":
    "The result is unknown; the server may have completed the query. You can retry manually.",
  "等待后可手动重试，不会自动请求。":
    "Retry manually when the wait ends. No automatic request will be sent.",
  "对比工具加载未完成，请检查网络后重试。":
    "The comparison tool did not load. Check your connection and retry.",
  重新加载工具: "Reload tool",
  "正在加载本地对比工具…": "Loading the local comparison tool…",
  "查询超时，结果未知。可以重新查询，不代表链上操作失败。":
    "The query timed out; the result is unknown. Retry the query; this does not mean an on-chain operation failed.",
  "网络连接失败，请检查网络后重试。":
    "Connection failed. Check your network and try again.",
  "服务返回了无法解析的响应，请稍后重试。":
    "The response could not be parsed. Try again later.",
  "查询未完成，请稍后重试。": "The query did not complete. Try again later.",
  "响应字段不完整，暂时无法展示可靠结果。":
    "The response is incomplete, so a reliable result cannot be shown.",
  "返回数据与查询不匹配。": "The returned data does not match this query.",
  "请求较多，请一分钟后重试。":
    "Too many requests. Wait one minute before trying again.",
  "共享限流暂时不可用，请稍后重试。":
    "The shared request guard is unavailable. Try again later.",
  "无法确认请求来源。": "The request source could not be confirmed.",
  "请输入有效的 Solana mint 地址（32 字节 Base58）。":
    "Enter a valid Solana mint address (32-byte Base58).",
  "接口不存在。": "This API route does not exist.",
  "查询超时，数据结果未知。请稍后重试。":
    "The data query timed out; the result is unknown. Try again later.",
  "暂时无法连接数据源，请稍后重试。":
    "The data provider could not be reached. Try again later.",
  "数据源请求额度暂时受限，请一分钟后重试。":
    "The provider is rate limited. Wait one minute before trying again.",
  "数据源授权不可用，请联系维护者。":
    "Provider authorization is unavailable. Contact the maintainer.",
  "数据源暂时不可用，请稍后重试。":
    "The data provider is temporarily unavailable. Try again later.",
  "部分池子的流动性缺失，集中度仅基于已知值。":
    "Some pool liquidity is missing. Concentration uses known values only.",
  "没有同时具备有效价格和流动性的基准池，暂不计算价格偏差。":
    "No reference pool has both a usable price and liquidity. Price deviations are unavailable.",
  "上游包含不匹配或重复池子，已排除。":
    "Mismatched or duplicate pools from the provider have been excluded.",
  "最新查询未成功，正在展示旧数据；获取时间未刷新。":
    "The latest query did not succeed. Showing older data with its original retrieval time.",
  "这是用于交互验收的合成样本，不代表真实市场。":
    "This is a synthetic workflow sample, not real market data.",
  "Wrapped SOL · 模拟样本": "Wrapped SOL · Synthetic sample",
  "示例 DEX A": "Sample DEX A",
  "示例 DEX B": "Sample DEX B",
  "示例 DEX C": "Sample DEX C",
  未收录代币: "Unindexed token",
  "链上账户尚未核验。": "The on-chain account has not been verified.",
  "地址格式无效，未请求 RPC。":
    "The address format is invalid. No RPC request was made.",
  "RPC 网络标识格式异常，无法核验。":
    "The RPC network identity is malformed. Verification is unavailable.",
  "RPC 网络与 Solana 主网不匹配，未核验账户。":
    "The RPC network does not match Solana mainnet. The account was not verified.",
  "RPC 配额服务暂时不可用，账户核验结果未知。":
    "The RPC quota service is unavailable. Account verification remains unknown.",
  "RPC 暂时限流，账户核验结果未知。":
    "The RPC is rate limited. Account verification remains unknown.",
  "RPC 请求无法建立。": "The RPC request could not be created.",
  "RPC 暂时不可用，账户核验结果未知。":
    "The RPC is unavailable. Account verification remains unknown.",
  "RPC 响应过大，未使用该数据。":
    "The RPC response exceeded the size limit and was not used.",
  "RPC 响应格式或请求标识不匹配。":
    "The RPC response format or request identity does not match.",
  "RPC 返回查询错误，账户核验结果未知。":
    "The RPC returned a query error. Account verification remains unknown.",
  "RPC 响应字段不完整，账户核验结果未知。":
    "The RPC response is incomplete. Account verification remains unknown.",
  "RPC 查询超时，账户核验结果未知。":
    "The RPC query timed out. Account verification remains unknown.",
  "无法完成 RPC 查询，账户核验结果未知。":
    "The RPC query could not complete. Account verification remains unknown.",
  "链上核验超时，结果未知。":
    "On-chain verification timed out. The result is unknown.",
  "RPC 缺少账户或 slot 字段，无法核验。":
    "The RPC account or slot field is missing. Verification is unavailable.",
  "该 RPC 在此 finalized slot 未查到账户；这不是全局不存在的证明。":
    "This RPC found no account at this finalized slot. This is not proof of global absence.",
  "RPC 账户结构不完整，无法核验。":
    "The RPC account structure is incomplete. Verification is unavailable.",
  "该账户不属于支持的 Token mint 类型。":
    "The account is not a supported token mint type.",
  "RPC 未提供可用的账户解析，暂不能核验类型。":
    "The RPC did not provide usable account parsing. The type remains unverified.",
  "Token 程序与解析器标识不一致，无法核验。":
    "The token program and parser identity disagree. Verification is unavailable.",
  "该账户是持币账户或多签账户，不是 mint。":
    "This is a token-holding or multisig account, not a mint.",
  "RPC 返回未支持的账户类型，无法核验。":
    "The RPC returned an unsupported account type. Verification is unavailable.",
  "Mint 基础字段缺失，无法核验。":
    "Required mint fields are missing. Verification is unavailable.",
  "Mint supply 字段异常，无法核验。":
    "The mint supply field is invalid. Verification is unavailable.",
  "该 mint 尚未初始化。": "This mint has not been initialized.",
  "Mint 权限字段不完整，无法核验。":
    "Mint authority fields are incomplete. Verification is unavailable.",
  "已核对主网 mint 基础结构；不代表价格、资金或代币安全已验证。":
    "The mainnet mint base structure is verified. This does not verify prices, reserves or token safety.",
  "已核对 Token-2022 基础 mint 结构，扩展转账规则未审计。":
    "The Token-2022 base mint structure is verified. Extension transfer rules are not audited.",
  "文件超过 1 MiB，未读取。请选择单份 PoolScope JSON 快照。":
    "The file exceeds 1 MiB and was not read. Choose one PoolScope JSON snapshot.",
  "文件读取结果无效。": "The file content could not be read.",
  "无法读取快照。": "The snapshot could not be read.",
  "文件读取失败，请重新选择。": "File reading failed. Select the file again.",
  "文件不是有效 JSON，请选择 PoolScope 导出的快照。":
    "This is not valid JSON. Choose a PoolScope snapshot export.",
  "快照字段、网络、样本范围或池地址不符合要求；请检查是否为完整导出，以及是否含重复池地址。":
    "Snapshot fields, network, coverage or pool addresses are invalid. Check for incomplete exports or duplicate pool addresses.",
  "模拟样本不能作为真实研究快照导入。":
    "Synthetic samples cannot be imported as real research observations.",
  "两份快照的 mint 不同，不能按代币名称合并比较。":
    "The snapshots have different mints. Token names cannot identify the same asset.",
  "两份快照的数据源不同，请使用同一来源的导出。":
    "The snapshots use different data providers. Use exports from the same source.",
  "快照 B 的查询时间必须晚于 A；重复导出或缓存快照不能代表新的观测。":
    "Snapshot B must be retrieved later than A. Repeated exports or identical cached snapshots are not new observations.",
  "未知（数据缺失）": "Unknown (missing data)",
  "基线为零，无法计算": "Zero baseline; cannot calculate",
  "上涨不足 0.0001%": "Increase below 0.0001%",
  "下跌不足 0.0001%": "Decrease below 0.0001%",
  "查询较多，请一分钟后重试。":
    "Too many queries. Wait one minute before trying again.",
  "共享缓存暂时不可用，查询未完成，请稍后重试。":
    "The shared cache is unavailable. The query did not complete; try again later.",
  "数据源返回了无法可靠解释的数据，请稍后重试。":
    "The provider response could not be interpreted reliably. Try again later.",
};
