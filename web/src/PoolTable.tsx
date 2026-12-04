import { useI18n } from "./i18n/I18n";
import type { Pool } from "./model";
import { money, percent, shortAddress } from "./format";

export function PoolTable({
  pools,
  referencePool,
  demo,
}: {
  pools: Pool[];
  referencePool: string;
  demo: boolean;
}) {
  const { t, locale } = useI18n();

  return (
    <section className="panel pool-panel">
      <div className="panel-heading">
        <h3>
          {t("池子明细")} <span className="count">{pools.length}</span>
        </h3>
        <span>{t("按已知流动性降序")}</span>
      </div>
      <div
        className="table-scroll"
        tabIndex={0}
        role="region"
        aria-label={t("池子明细表，可横向滚动")}
      >
        <table>
          <caption className="sr-only">
            {t("同一代币的各池 USD 价格、流动性及 24 小时成交额")}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t("交易池 / DEX")}</th>
              <th scope="col">{t("目标代币价格")}</th>
              <th scope="col">{t("相对基准偏差")}</th>
              <th scope="col">{t("池子流动性")}</th>
              <th scope="col">{t("24h 成交额")}</th>
              <th scope="col">{t("来源")}</th>
            </tr>
          </thead>
          <tbody>
            {pools.map((pool) => (
              <tr key={pool.address}>
                <td>
                  <div className="pool-name">
                    {pool.name}
                    {pool.address === referencePool && (
                      <span className="reference-tag">{t("基准")}</span>
                    )}
                  </div>
                  <span className="pool-dex">
                    {t(pool.dex)} · {shortAddress(pool.address)}
                  </span>
                </td>
                <td>{money(pool.priceUsd)}</td>
                <td
                  className={
                    pool.deviationPct !== null &&
                    Math.abs(Number(pool.deviationPct)) > 1
                      ? "deviation"
                      : ""
                  }
                >
                  {percent(pool.deviationPct, true)}
                </td>
                <td>{money(pool.liquidityUsd, true)}</td>
                <td>{money(pool.volume24hUsd, true)}</td>
                <td>
                  {demo ? (
                    <span className="muted">{t("模拟")}</span>
                  ) : (
                    <a
                      href={`https://www.geckoterminal.com/solana/pools/${encodeURIComponent(pool.address)}`}
                      aria-label={
                        locale === "en"
                          ? `View ${pool.name} pool`
                          : `查看 ${pool.name} 池子`
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      ↗
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
