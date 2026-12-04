import { useI18n } from "../i18n/I18n";
import type { Report } from "../model";
import { money, shortAddress } from "../format";
import { downloadText } from "../download";
import { analyzePools, PRICE_SCREEN_PCT } from "./analyze";
import { dataAttribution, researchMarkdown } from "./markdown";

export function ResearchBrief({
  report,
  stale = false,
}: {
  report: Report;
  stale?: boolean;
}) {
  const { t, locale } = useI18n();

  const r = analyzePools(report.pools);
  const demo = report.cacheState === "demo";
  const source = dataAttribution(report);
  return (
    <section className="panel research-brief" aria-label={t("可复核研究简报")}>
      <div className="brief-heading">
        <div>
          <span className="eyebrow">RESEARCH BRIEF / V1</span>
          <h3>{t("这些数字，支持什么结论？")}</h3>
        </div>
        <button
          className="secondary"
          onClick={() =>
            downloadText(
              researchMarkdown(report),
              "text/markdown;charset=utf-8",
              `poolscope-brief-${report.mint}.md`,
            )
          }
        >
          {t("↓ 下载英文简报")}
        </button>
      </div>
      {demo && (
        <p className="brief-caution">
          {t("模拟样本 · 以下结论仅用于展示方法")}
        </p>
      )}
      {!demo && stale && (
        <p className="brief-caution">
          {t("旧快照 · 请刷新后再使用结论，原取回时间未变")}
        </p>
      )}
      <div className="brief-grid">
        <article>
          <span className="eyebrow">{t("01 / 单池依赖")}</span>
          {r.remainingPct !== null && r.topPool ? (
            <>
              <h4>
                {t("移除最大池后，样本还剩")} <strong>{r.remainingPct}%</strong>{" "}
                {t("流动性")}
              </h4>
              <p>
                {t("最大池占已知总额的")} {r.topSharePct}
                {t("%。这是对单个池的依赖程度，不是提款或成交模拟。")}
              </p>
              <PoolEvidence
                address={r.topPool.address}
                name={r.topPool.name}
                demo={demo}
              />
            </>
          ) : (
            <>
              <h4>{t("暂不能计算单池依赖")}</h4>
              <p>{t("没有正的已知流动性总额；未知值没有被补成零。")}</p>
            </>
          )}
          <small>
            {t("已知流动性覆盖")} {r.liquidityKnown}/{r.sampleCount}{" "}
            {t("池 · 仅当前页样本")}
          </small>
        </article>
        <article>
          <span className="eyebrow">{t("02 / 报价一致性")}</span>
          {r.comparable ? (
            <>
              <h4>
                <strong>
                  {r.outliers.length}/{r.priceKnown}
                </strong>{" "}
                {t("个有效报价偏离中位数超过")} {PRICE_SCREEN_PCT}%
              </h4>
              <p>
                {t("未加权中位数")} {money(r.medianPrice)}
                {locale === "en" ? ". " : "。"}
                {r.outliers.length
                  ? t("先核查下面的池，再解释价格差。")
                  : t("样本内未触发此筛查条件；不代表价格或池子安全。")}
              </p>
              <div className="brief-witnesses">
                {r.outliers.slice(0, 3).map(({ pool }) => (
                  <PoolEvidence
                    key={pool.address}
                    address={pool.address}
                    name={pool.name}
                    demo={demo}
                  />
                ))}
              </div>
              {r.outliers.length > 3 && (
                <p>
                  {t("完整")} {r.outliers.length}{" "}
                  {t("个池的地址和偏差见下载简报。")}
                </p>
              )}
            </>
          ) : (
            <>
              <h4>{t("报价样本不足，暂不判断一致性")}</h4>
              <p>{t("至少需要两个正价格；缺失和零价格不参与中位数计算。")}</p>
            </>
          )}
          <small>
            {t("正价格覆盖")} {r.priceKnown}/{r.sampleCount}{" "}
            {t("池 · 10% 是筛查阈值，不是安全标准")}
          </small>
        </article>
      </div>
      <details className="brief-method">
        <summary>{t("查看计算方法与结论边界")}</summary>
        <p>
          {t(
            "剩余比例 =（已知流动性总额 − 最大池流动性）/ 已知总额。仅移除该池的样本记录，不预测实际资金变化。",
          )}
        </p>
        <p>
          {t(
            "价格按正值排序；偶数样本取中间两值的精确平均数。偏离 = |价格 − 中位数| / 中位数，严格大于 10% 才计入。小池与大池权重相同；同一索引商的多池数据不构成独立来源验证。",
          )}
        </p>
        <p>
          {t("只分析第一页最多")} {report.sampleLimit}{" "}
          {t(
            "个池。Mint 基础结构核验不能证明池储备或报价真实；未计入手续费、滑点和索引延迟。简报为确定性计算，原始值和时间保留在导出内。",
          )}
        </p>
      </details>
      <p className="brief-source">
        {demo ? (
          t("Synthetic data / 合成样本")
        ) : (
          <a href={source.url ?? undefined} target="_blank" rel="noreferrer">
            {source.label} ↗
          </a>
        )}{" "}
        {t("· 取回于")}{" "}
        <time dateTime={report.fetchedAt}>{report.fetchedAt}</time>
      </p>
    </section>
  );
}
function PoolEvidence({
  address,
  name,
  demo,
}: {
  address: string;
  name: string;
  demo: boolean;
}) {
  const { t } = useI18n();

  return demo ? (
    <span className="brief-evidence">
      {t("模拟池：")}
      {name}
    </span>
  ) : (
    <a
      className="brief-evidence"
      title={address}
      href={`https://www.geckoterminal.com/solana/pools/${encodeURIComponent(address)}`}
      target="_blank"
      rel="noreferrer"
    >
      {t("证据：")}
      {name} · {shortAddress(address)} ↗
    </a>
  );
}
