import { useI18n } from "../i18n/I18n";
import { money, shortAddress } from "../format";
import type { Comparison } from "./compare";
import { changeLabel } from "./decimal";

const presenceLabels = {
  shared: "两份样本共有",
  only_after: "仅 B 样本出现",
  only_before: "仅 A 样本出现",
};
export function ComparisonTable({ comparison }: { comparison: Comparison }) {
  const { t } = useI18n();

  return (
    <>
      <div className="comparison-counts" role="status">
        <span>
          {t("共有池")} <strong>{comparison.shared}</strong>
        </span>
        <span>
          {t("仅 B 出现")} <strong>{comparison.added}</strong>
        </span>
        <span>
          {t("仅 A 出现")} <strong>{comparison.absent}</strong>
        </span>
      </div>
      {comparison.rows.length === 0 ? (
        <p className="comparison-note">
          {t("两份快照都没有收录池子，无法计算逐池变化。")}
        </p>
      ) : (
        <div
          className="table-scroll comparison-table"
          tabIndex={0}
          role="region"
          aria-label={t("快照逐池差异表，可横向滚动")}
        >
          <table>
            <caption className="sr-only">
              {t("快照 A 到 B 的样本池变化；百分比以 A 为基线")}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t("池子 / 地址")}</th>
                <th scope="col">{t("样本覆盖")}</th>
                <th scope="col">{t("价格 A → B")}</th>
                <th scope="col">{t("价格变化")}</th>
                <th scope="col">{t("池总流动性 A → B")}</th>
                <th scope="col">{t("流动性变化")}</th>
              </tr>
            </thead>
            <tbody>
              {comparison.rows.map((row) => (
                <tr key={row.address}>
                  <th scope="row" className="comparison-pool">
                    <span>{(row.after ?? row.before)?.name}</span>
                    <code title={row.address}>{shortAddress(row.address)}</code>
                  </th>
                  <td>{t(presenceLabels[row.presence])}</td>
                  <td
                    title={`${row.before?.priceUsd ?? "unknown"} → ${row.after?.priceUsd ?? "unknown"}`}
                  >
                    {money(row.before?.priceUsd ?? null)}
                    <span className="comparison-arrow"> → </span>
                    {money(row.after?.priceUsd ?? null)}
                  </td>
                  <td className="deviation">{t(changeLabel(row.price))}</td>
                  <td
                    title={`${row.before?.liquidityUsd ?? "unknown"} → ${row.after?.liquidityUsd ?? "unknown"}`}
                  >
                    {money(row.before?.liquidityUsd ?? null, true)}
                    <span className="comparison-arrow"> → </span>
                    {money(row.after?.liquidityUsd ?? null, true)}
                  </td>
                  <td>{t(changeLabel(row.liquidity))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="comparison-note">
        {t(
          "“仅 A / B 出现”表示第一页样本覆盖变化，不证明池子已创建或关闭。流动性变化不等于净资金流入；两次价格也不是可同时执行的报价。",
        )}
      </p>
    </>
  );
}
