import { useI18n } from "./i18n/I18n";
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
  const { t, locale } = useI18n();

  const verified = !demo && evidence?.status === "verified";
  return (
    <section
      className={`panel chain-panel ${verified ? "chain-verified" : ""}`}
      aria-label={t("链上账户证据")}
    >
      <div className="panel-heading">
        <h3>{t("独立链上账户核验")}</h3>
        <span>{demo ? "SAMPLE ONLY" : "SOLANA JSON-RPC"}</span>
      </div>
      {!evidence || demo ? (
        <p className="chain-message">
          {demo
            ? t("模拟样本不执行链上查询，也不代表 mint 已验证。")
            : t("此快照没有独立链上账户证据。")}
        </p>
      ) : (
        <>
          <div className="chain-status">
            <span className="dot" />
            <strong>{t(statusLabels[evidence.status])}</strong>
            <span>{evidence.program || t("账户类型未确认")}</span>
          </div>
          <p className="chain-message">{t(evidence.reason)}</p>
          <details className="chain-details">
            <summary>{t("展开链上账户详情")}</summary>
            <dl className="chain-facts">
              <div>
                <dt>{t("网络")}</dt>
                <dd>
                  {evidence.network === "solana-mainnet"
                    ? t("Solana 主网")
                    : t("未确认主网")}
                </dd>
              </div>
              <div>
                <dt>{t("请求确认级别")}</dt>
                <dd>{evidence.commitment}</dd>
              </div>
              <div>
                <dt>RPC slot</dt>
                <dd>{evidence.slot?.toLocaleString("en-US") ?? t("未知")}</dd>
              </div>
              <div>
                <dt>{t("代币精度")}</dt>
                <dd>{verified ? evidence.decimals : t("未知")}</dd>
              </div>
              <div>
                <dt>{t("增发权限")}</dt>
                <dd
                  title={
                    verified ? (evidence.mintAuthority ?? undefined) : undefined
                  }
                >
                  {verified
                    ? evidence.mintAuthority
                      ? shortAddress(evidence.mintAuthority)
                      : t("已撤销")
                    : t("未知")}
                </dd>
              </div>
              <div>
                <dt>{t("冻结权限")}</dt>
                <dd
                  title={
                    verified
                      ? (evidence.freezeAuthority ?? undefined)
                      : undefined
                  }
                >
                  {verified
                    ? evidence.freezeAuthority
                      ? shortAddress(evidence.freezeAuthority)
                      : t("已撤销")
                    : t("未知")}
                </dd>
              </div>
            </dl>
          </details>
          {verified && evidence.program === "Token-2022" && (
            <p className="chain-message chain-caution">
              {t("Token-2022 扩展：")}{" "}
              {evidence.extensions.length
                ? evidence.extensions.join(locale === "en" ? ", " : "、")
                : t("RPC 未列出")}{" "}
              {t("。这里只核验基础账户结构，不验证扩展转账限制。")}
            </p>
          )}
          <p className="chain-meta">
            {t("查询时间")} {new Date(evidence.checkedAt).toISOString()}{" "}
            {t("· 与行情快照独立。权限已撤销也不等于代币安全。")}
          </p>
        </>
      )}
    </section>
  );
}
