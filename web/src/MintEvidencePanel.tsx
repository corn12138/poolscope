import type { MintEvidence } from "./model";
import { shortAddress } from "./format";

const statusLabels = {
  verified: "Mint 基础结构已核验",
  not_mint: "该地址不是 mint",
  not_found: "该 RPC 当前未查到账户",
  uninitialized: "Mint 尚未初始化",
  unknown: "链上核验结果未知",
  network_mismatch: "RPC 网络不匹配",
};

export function MintEvidencePanel({
  evidence,
  demo,
}: {
  evidence: MintEvidence | null;
  demo: boolean;
}) {
  const verified = !demo && evidence?.status === "verified";
  return (
    <section
      className={`panel chain-panel ${verified ? "chain-verified" : ""}`}
      aria-label="链上账户证据"
    >
      <div className="panel-heading">
        <h3>独立链上账户核验</h3>
        <span>{demo ? "SAMPLE ONLY" : "SOLANA JSON-RPC"}</span>
      </div>
      {!evidence || demo ? (
        <p className="chain-message">
          {demo
            ? "模拟样本不执行链上查询，也不代表 mint 已验证。"
            : "此快照没有独立链上账户证据。"}
        </p>
      ) : (
        <>
          <div className="chain-status">
            <span className="dot" />
            <strong>{statusLabels[evidence.status]}</strong>
            <span>{evidence.program || "账户类型未确认"}</span>
          </div>
          <p className="chain-message">{evidence.reason}</p>
          <dl className="chain-facts">
            <div>
              <dt>网络</dt>
              <dd>
                {evidence.network === "solana-mainnet"
                  ? "Solana 主网"
                  : "未确认主网"}
              </dd>
            </div>
            <div>
              <dt>请求确认级别</dt>
              <dd>{evidence.commitment}</dd>
            </div>
            <div>
              <dt>RPC slot</dt>
              <dd>{evidence.slot?.toLocaleString("en-US") ?? "未知"}</dd>
            </div>
            <div>
              <dt>代币精度</dt>
              <dd>{verified ? evidence.decimals : "未知"}</dd>
            </div>
            <div>
              <dt>增发权限</dt>
              <dd
                title={
                  verified ? (evidence.mintAuthority ?? undefined) : undefined
                }
              >
                {verified
                  ? evidence.mintAuthority
                    ? shortAddress(evidence.mintAuthority)
                    : "已撤销"
                  : "未知"}
              </dd>
            </div>
            <div>
              <dt>冻结权限</dt>
              <dd
                title={
                  verified ? (evidence.freezeAuthority ?? undefined) : undefined
                }
              >
                {verified
                  ? evidence.freezeAuthority
                    ? shortAddress(evidence.freezeAuthority)
                    : "已撤销"
                  : "未知"}
              </dd>
            </div>
          </dl>
          {verified && evidence.program === "Token-2022" && (
            <p className="chain-message chain-caution">
              Token-2022 扩展：
              {evidence.extensions.length
                ? evidence.extensions.join("、")
                : "RPC 未列出"}
              。这里只核验基础账户结构，不验证扩展转账限制。
            </p>
          )}
          <p className="chain-meta">
            查询时间 {new Date(evidence.checkedAt).toISOString()} ·
            与行情快照独立。权限已撤销也不等于代币安全。
          </p>
        </>
      )}
    </section>
  );
}
