import { useI18n } from "../i18n/I18n";
import { useId } from "react";
import { shortAddress } from "../format";
import { compareSnapshots } from "./compare";
import { ComparisonTable } from "./ComparisonTable";
import { useSnapshotFile, type FileState } from "./useSnapshotFile";

export function SnapshotCompare() {
  const { t } = useI18n();

  const before = useSnapshotFile(),
    after = useSnapshotFile();
  let comparison = null,
    error = "";
  if (before.state.status === "ready" && after.state.status === "ready") {
    try {
      comparison = compareSnapshots(
        before.state.snapshot,
        after.state.snapshot,
      );
    } catch (reason) {
      error = reason instanceof Error ? reason.message : "快照无法比较。";
    }
  }
  return (
    <details className="panel compare-workspace" id="snapshot-compare">
      <summary>
        <span>{t("快照对比")}</span>
        <span>{t("比较两次观测 ↗")}</span>
      </summary>
      <div className="comparison-intro">
        <p>
          {t(
            "先导出两次查询结果，再选择较早的 A 和较新的 B。按同一 mint、同一来源、精确池地址比较。",
          )}
        </p>
        <p className="comparison-trust">
          {t("本地导入 · 文件不会上传 · 未校验文件真实性")}
        </p>
      </div>
      <div className="comparison-inputs">
        <SnapshotInput
          label={t("快照 A · 较早基线")}
          state={before.state}
          load={before.load}
          clear={before.clear}
        />
        <SnapshotInput
          label={t("快照 B · 较新观测")}
          state={after.state}
          load={after.load}
          clear={after.clear}
        />
      </div>
      {error && (
        <p className="comparison-error" role="alert">
          {t(error)}
        </p>
      )}
      {comparison ? (
        <ComparisonTable comparison={comparison} />
      ) : (
        !error && (
          <p className="comparison-note">
            {t(
              "选择两份兼容快照后显示逐池差异；相同查询时间的缓存结果不会被当作新观测。",
            )}
          </p>
        )
      )}
    </details>
  );
}

function SnapshotInput({
  label,
  state,
  load,
  clear,
}: {
  label: string;
  state: FileState;
  load: (file: File) => void;
  clear: () => void;
}) {
  const { t, locale } = useI18n();

  const id = useId();
  return (
    <section className="snapshot-input" aria-label={label}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="file"
        accept=".json,application/json"
        aria-describedby={`${id}-help`}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) load(file);
          event.currentTarget.value = "";
        }}
      />
      <small id={`${id}-help`}>
        {t("单份 JSON，最大 1 MiB；仅在当前页面保留。")}
      </small>
      {state.status !== "empty" && (
        <div className="snapshot-selection">
          <span title={state.name}>{state.name}</span>
          <button
            className="text-button"
            onClick={clear}
            aria-label={locale === "en" ? `Clear ${label}` : `清空${label}`}
          >
            {t("清空")}
          </button>
        </div>
      )}
      <div aria-live="polite" aria-busy={state.status === "loading"}>
        {state.status === "loading" && (
          <p role="status">{t("正在读取本地文件…")}</p>
        )}
        {state.status === "error" && (
          <p className="field-error" role="alert">
            {t(state.message)}
          </p>
        )}
        {state.status === "ready" && (
          <div className="snapshot-meta">
            <p>
              <strong>{state.snapshot.symbol}</strong>{" "}
              <code title={state.snapshot.mint}>
                {shortAddress(state.snapshot.mint)}
              </code>
            </p>
            <p>
              {state.snapshot.source} · {state.snapshot.pools.length}{" "}
              {t("个样本池")}
            </p>
            <p>
              {t("原始查询时间")}{" "}
              <time dateTime={state.snapshot.fetchedAt}>
                {new Date(state.snapshot.fetchedAt).toISOString()}
              </time>
            </p>
            {state.snapshot.cacheState === "stale" && (
              <p className="comparison-trust">
                {t("此文件导出时已标记为旧数据。")}
              </p>
            )}
            {!state.snapshot.network && (
              <p className="comparison-trust">
                {t(
                  "旧版导出未声明网络；按 PoolScope Solana 格式解读，未独立核验。",
                )}
              </p>
            )}
            {state.snapshot.warnings.length > 0 && (
              <details>
                <summary>
                  {t("原始数据提示（")}
                  {state.snapshot.warnings.length}
                  {locale === "en" ? ")" : "）"}
                </summary>
                <ul>
                  {state.snapshot.warnings.map((warning, index) => (
                    <li key={index}>{t(warning)}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
