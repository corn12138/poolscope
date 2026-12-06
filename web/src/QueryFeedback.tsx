import { useI18n } from "./i18n/I18n";
import type { QueryState } from "./useReport";

export function QueryFeedback({
  state,
  retry,
  cancel,
  cooldown,
}: {
  state: QueryState;
  retry: () => void;
  cancel: () => void;
  cooldown: number;
}) {
  const { t, locale } = useI18n();
  if (state.status === "idle") return null;
  if (state.status === "success")
    return (
      <p className="sr-only" role="status">
        {locale === "en"
          ? `Query complete. ${state.report.pools.length} indexed pools. Results below.`
          : `查询完成，共 ${state.report.pools.length} 个已收录池。结果在下方。`}
      </p>
    );
  if (state.status === "loading")
    return (
      <section className="loading-state" aria-busy="true">
        <span className="spinner" aria-hidden="true" />
        <h2 role="status">{t("正在获取池子数据")}</h2>
        <p>{t("正在核对目标代币与池子关系，请稍候。可以提交另一个地址。")}</p>
        <button className="secondary" onClick={cancel}>
          {t("停止等待")}
        </button>
      </section>
    );
  if (state.status === "cancelled")
    return (
      <section className="loading-state">
        <h2 role="status">{t("已停止等待")}</h2>
        <p>{t("结果未知；服务器可能已完成查询。你可以手动重新查询。")}</p>
        <button className="secondary" onClick={retry}>
          {t("重新查询")}
        </button>
      </section>
    );
  return (
    <section className="error-state">
      <div role="alert">
        <span className="status-icon" aria-hidden="true">
          !
        </span>
        <h2>{t("这次查询未完成")}</h2>
        <p>{t(state.error.message)}</p>
        {state.error.requestId && (
          <code>
            {t("请求编号：")}
            {state.error.requestId}
          </code>
        )}
      </div>
      <button
        className="secondary"
        onClick={
          state.error.code === "ASSET_LOAD"
            ? () => window.location.reload()
            : retry
        }
        disabled={cooldown > 0}
      >
        {cooldown > 0
          ? locale === "en"
            ? `Retry in ${cooldown}s`
            : `${cooldown} 秒后可重试`
          : state.error.code === "ASSET_LOAD"
            ? t("重新加载页面")
            : t("重新查询")}
      </button>
      {cooldown > 0 && <p>{t("等待后可手动重试，不会自动请求。")}</p>}
    </section>
  );
}
