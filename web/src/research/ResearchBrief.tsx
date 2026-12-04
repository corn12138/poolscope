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
  const r = analyzePools(report.pools);
  const demo = report.cacheState === "demo";
  const source = dataAttribution(report);
  return (
    <section className="panel research-brief" aria-label="可复核研究简报">
      <div className="brief-heading">
        <div>
          <span className="eyebrow">RESEARCH BRIEF / V1</span>
          <h3>这些数字，支持什么结论？</h3>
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
          ↓ 下载英文简报
        </button>
      </div>
      {demo && (
        <p className="brief-caution">模拟样本 · 以下结论仅用于展示方法</p>
      )}
      {!demo && stale && (
        <p className="brief-caution">
          旧快照 · 请刷新后再使用结论，原取回时间未变
        </p>
      )}
      <div className="brief-grid">
        <article>
          <span className="eyebrow">01 / 单池依赖</span>
          {r.remainingPct !== null && r.topPool ? (
            <>
              <h4>
                移除最大池后，样本还剩 <strong>{r.remainingPct}%</strong> 流动性
              </h4>
              <p>
                最大池占已知总额的 {r.topSharePct}
                %。这是对单个池的依赖程度，不是提款或成交模拟。
              </p>
              <PoolEvidence
                address={r.topPool.address}
                name={r.topPool.name}
                demo={demo}
              />
            </>
          ) : (
            <>
              <h4>暂不能计算单池依赖</h4>
              <p>没有正的已知流动性总额；未知值没有被补成零。</p>
            </>
          )}
          <small>
            已知流动性覆盖 {r.liquidityKnown}/{r.sampleCount} 池 · 仅当前页样本
          </small>
        </article>
        <article>
          <span className="eyebrow">02 / 报价一致性</span>
          {r.comparable ? (
            <>
              <h4>
                <strong>
                  {r.outliers.length}/{r.priceKnown}
                </strong>{" "}
                个有效报价偏离中位数超过 {PRICE_SCREEN_PCT}%
              </h4>
              <p>
                未加权中位数 {money(r.medianPrice)}。
                {r.outliers.length
                  ? "先核查下面的池，再解释价格差。"
                  : "样本内未触发此筛查条件；不代表价格或池子安全。"}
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
                <p>完整 {r.outliers.length} 个池的地址和偏差见下载简报。</p>
              )}
            </>
          ) : (
            <>
              <h4>报价样本不足，暂不判断一致性</h4>
              <p>至少需要两个正价格；缺失和零价格不参与中位数计算。</p>
            </>
          )}
          <small>
            正价格覆盖 {r.priceKnown}/{r.sampleCount} 池 · 10%
            是筛查阈值，不是安全标准
          </small>
        </article>
      </div>
      <details className="brief-method">
        <summary>查看计算方法与结论边界</summary>
        <p>
          剩余比例 =（已知流动性总额 − 最大池流动性）/
          已知总额。仅移除该池的样本记录，不预测实际资金变化。
        </p>
        <p>
          价格按正值排序；偶数样本取中间两值的精确平均数。偏离 = |价格 − 中位数|
          / 中位数，严格大于 10%
          才计入。小池与大池权重相同；同一索引商的多池数据不构成独立来源验证。
        </p>
        <p>
          只分析第一页最多 {report.sampleLimit} 个池。Mint
          基础结构核验不能证明池储备或报价真实；未计入手续费、滑点和索引延迟。简报为确定性计算，原始值和时间保留在导出内。
        </p>
      </details>
      <p className="brief-source">
        {demo ? (
          "Synthetic data / 合成样本"
        ) : (
          <a href={source.url ?? undefined} target="_blank" rel="noreferrer">
            {source.label} ↗
          </a>
        )}{" "}
        · 取回于 <time dateTime={report.fetchedAt}>{report.fetchedAt}</time>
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
  return demo ? (
    <span className="brief-evidence">模拟池：{name}</span>
  ) : (
    <a
      className="brief-evidence"
      title={address}
      href={`https://www.geckoterminal.com/solana/pools/${encodeURIComponent(address)}`}
      target="_blank"
      rel="noreferrer"
    >
      证据：{name} · {shortAddress(address)} ↗
    </a>
  );
}
