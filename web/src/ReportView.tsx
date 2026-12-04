import { useI18n } from "./i18n/I18n";
import { useEffect, useState } from "react";
import type { Report } from "./model";
import { money, percent } from "./format";
import { AddressActions } from "./AddressActions";
import { PoolTable } from "./PoolTable";
import { MintEvidencePanel } from "./MintEvidencePanel";
import { ResearchBrief } from "./research/ResearchBrief";
import { dataAttribution } from "./research/markdown";
import { downloadText } from "./download";

function exportReport(report: Report) {
  const content = {
    ...report,
    schemaVersion: 1,
    network: "solana-mainnet",
    scope:
      "First page; up to 20 provider-indexed Solana pools. Price deviation is not executable profit.",
    exportedAt: new Date().toISOString(),
  };
  downloadText(
    JSON.stringify(content, null, 2),
    "application/json",
    `poolscope-${report.mint}-${report.cacheState}.json`,
  );
}

export function ReportView({
  report,
  onRefresh,
}: {
  report: Report;
  onRefresh: () => void;
}) {
  const { t, locale } = useI18n();

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, []);
  const demo = report.cacheState === "demo";
  const attribution = dataAttribution(report);
  const age = Math.max(
    0,
    Math.floor((now - Date.parse(report.fetchedAt)) / 1000),
  );
  const stale = !demo && (report.cacheState === "stale" || age > 300);
  const status = demo
    ? "模拟样本 · 非真实行情"
    : stale
      ? "旧数据 · 请刷新"
      : report.cacheState === "fresh"
        ? "缓存快照"
        : "本次查询快照";
  return (
    <section className="report" aria-label={t("分析结果")}>
      <div className={`data-status ${demo || stale ? "caution" : ""}`}>
        <div>
          <span className="dot" />
          <strong>{t(status)}</strong>
          <span>
            {demo
              ? t("仅用于体验和交互测试")
              : locale === "en"
                ? `Retrieved ${new Date(report.fetchedAt).toLocaleTimeString("en-GB", { hour12: false })} · ${age < 60 ? `${age}s ago` : `${Math.floor(age / 60)}m ago`}`
                : `取回于 ${new Date(report.fetchedAt).toLocaleTimeString("zh-CN", { hour12: false })} · ${age < 60 ? `${age} 秒前` : `${Math.floor(age / 60)} 分钟前`}`}
          </span>
        </div>
        <button className="text-button" onClick={onRefresh}>
          {t("↻ 重新查询")}
        </button>
      </div>
      <div className="asset-header">
        <div className="asset-title">
          <span className="token-icon">≋</span>
          <div>
            <h2>
              {report.symbol} <span>{t(report.name)}</span>
            </h2>
            <AddressActions address={report.mint} />
          </div>
        </div>
        <button className="secondary" onClick={() => exportReport(report)}>
          {t("↓ 导出快照")}
        </button>
      </div>
      <ResearchBrief report={report} stale={stale} />
      <MintEvidencePanel evidence={report.mintEvidence} demo={demo} />
      {report.pools.length === 0 ? (
        <div className="empty-start">
          <h2>{t("暂无已收录池子")}</h2>
          <p>
            {t(
              "数据源没有返回该地址的池子。这不代表代币不存在，也不代表交易失败。",
            )}
          </p>
        </div>
      ) : (
        <>
          <div className="metrics">
            <Metric
              label={t("基准池价格")}
              value={money(report.referencePrice)}
              detail={t("已知流动性最高的有效池")}
            />
            <Metric
              label={t("样本池总流动性")}
              value={money(report.totalLiquidity, true)}
              detail={
                locale === "en"
                  ? `${report.pools.length} pools · first-page sample only`
                  : `${report.pools.length} 个池 · 仅当前页样本`
              }
            />
            <Metric
              label={t("最大价格偏差")}
              value={percent(report.maxDeviationPct)}
              detail={t("相对基准的最大绝对偏差")}
            />
            <Metric
              label={t("最大池流动性占比")}
              value={percent(report.topSharePct)}
              detail={t("已知流动性样本内的集中度")}
            />
          </div>
          <div className="analysis-grid">
            <div className="panel distribution">
              <div className="panel-heading">
                <h3>{t("流动性分布")}</h3>
                <span>{t("TOP 5 / 样本占比")}</span>
              </div>
              <div className="bars">
                {report.pools.slice(0, 5).map((pool, index) => (
                  <div className="bar-row" key={pool.address}>
                    <div>
                      <span>
                        <i>{String(index + 1).padStart(2, "0")}</i>
                        {pool.name}
                      </span>
                      <strong>{percent(pool.sharePct)}</strong>
                    </div>
                    <div className="bar-track">
                      <div
                        className={`bar-fill fill-${index}`}
                        style={{
                          width: `${Math.min(100, Math.max(0, Number(pool.sharePct ?? 0)))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="panel insight">
              <div className="panel-heading">
                <h3>{t("如何解读这份结果")}</h3>
                <span>READ THE SIGNAL</span>
              </div>
              <div className="insight-item">
                <span>01</span>
                <p>
                  <strong>{t("价格偏差 ≠ 可兑现收益")}</strong>{" "}
                  {t(
                    "没有扣除手续费、滑点和路由成本，也不是同时刻的可执行报价。",
                  )}
                </p>
              </div>
              <div className="insight-item">
                <span>02</span>
                <p>
                  <strong>{t("流动性集中，代表依赖集中")}</strong>{" "}
                  {t(
                    "占比仅覆盖返回的池子；池子总储备不等于目标代币的可成交深度。",
                  )}
                </p>
              </div>
              <div className="insight-item">
                <span>03</span>
                <p>
                  <strong>{t("先核对，再下结论")}</strong>{" "}
                  {t(
                    "上游报告值未经独立链上储备验证。异常数值是核查线索，不是安全评级。",
                  )}
                </p>
              </div>
            </div>
          </div>
          <PoolTable
            pools={report.pools}
            referencePool={report.referencePool}
            demo={demo}
          />
        </>
      )}
      {report.warnings.length > 0 && (
        <div className="warnings" role="status">
          {report.warnings.map((w) => (
            <p key={t(w)}>△ {t(w)}</p>
          ))}
        </div>
      )}
      <div className="provenance">
        <div>
          <span className="eyebrow">DATA PROVENANCE</span>
          <p>
            {demo ? (
              t("Synthetic data / 合成样本")
            ) : (
              <a
                href={attribution.url ?? undefined}
                target="_blank"
                rel="noreferrer"
              >
                {attribution.label} ↗
              </a>
            )}
          </p>
        </div>
        <p>
          {t("Solana 主网 · 第一页，最多")} {report.sampleLimit} {t("个池")}{" "}
          <br /> {t("取回时间不是逐笔成交时间；数据源可能有索引延迟。")}
        </p>
      </div>
    </section>
  );
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}
