import { EXAMPLE_MINT } from "./address";
import { useI18n } from "./i18n/I18n";

export const PYUSD_MINT = "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo";
export function ExampleCards({
  onSelect,
}: {
  onSelect: (mint: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="example-cards">
      <button type="button" onClick={() => onSelect(PYUSD_MINT)}>
        <span className="eyebrow">PYUSD / TOKEN-2022</span>
        <strong>
          {t("报价接近，流动性也分散吗？")} <span aria-hidden="true">↗</span>
        </strong>
        <span>{t("用真实稳定币样本，查看最大池依赖与数据覆盖。")}</span>
        <small>{t("查询真实数据 · 结果会随市场变化")}</small>
      </button>
      <button type="button" onClick={() => onSelect(EXAMPLE_MINT)}>
        <span className="eyebrow">WRAPPED SOL / TOKEN PROGRAM</span>
        <strong>
          {t("同一个代币，池间报价一致吗？")} <span aria-hidden="true">↗</span>
        </strong>
        <span>{t("比较跨池价格，并追溯每条观察的来源。")}</span>
        <small>{t("查询真实数据 · 不连接钱包")}</small>
      </button>
    </div>
  );
}
