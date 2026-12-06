import { useEffect, useRef, useState, type ComponentType } from "react";
import { useI18n } from "../i18n/I18n";

export function SnapshotCompare() {
  const { t } = useI18n();
  const [Content, setContent] = useState<ComponentType | null>(null);
  const [error, setError] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function load() {
    if (Content || pending.current) return;
    pending.current = true;
    setError(false);
    try {
      const module = await import("./SnapshotComparison");
      if (mounted.current) setContent(() => module.SnapshotComparison);
    } catch {
      if (mounted.current) setError(true);
    } finally {
      pending.current = false;
    }
  }
  return (
    <details
      className="panel compare-workspace"
      id="snapshot-compare"
      onToggle={(event) => {
        if (event.currentTarget.open) void load();
      }}
    >
      <summary>
        <span>{t("快照对比")}</span>
        <span>{t("比较两次观测 ↗")}</span>
      </summary>
      {/* Keep the loaded subtree mounted when collapsed so local files survive. */}
      {Content ? (
        <Content />
      ) : error ? (
        <div className="comparison-note">
          <p role="alert">{t("对比工具加载未完成，请检查网络后重试。")}</p>
          <button className="secondary" onClick={() => void load()}>
            {t("重新加载工具")}
          </button>
          <p>
            {t("如果重试仍失败，请重新加载页面。当前结果和已导入文件将清空。")}
          </p>
          <button
            className="secondary"
            onClick={() => window.location.reload()}
          >
            {t("重新加载页面")}
          </button>
        </div>
      ) : (
        <p className="comparison-note" role="status">
          {t("正在加载本地对比工具…")}
        </p>
      )}
    </details>
  );
}
