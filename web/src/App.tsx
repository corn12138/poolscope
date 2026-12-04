import { I18nProvider, LanguageSwitch, useI18n } from "./i18n/I18n";
import { useState, type FormEvent } from "react";
import { EXAMPLE_MINT, validMint } from "./model";
import { useReport } from "./useReport";
import { ReportView } from "./ReportView";
import { ExampleCards, PYUSD_MINT } from "./ExampleCards";
import { SnapshotCompare } from "./compare/SnapshotCompare";

export default function App() {
  return (
    <I18nProvider>
      <Workspace />
    </I18nProvider>
  );
}

function Workspace() {
  const { t } = useI18n();

  const [mint, setMint] = useState("");
  const [validation, setValidation] = useState("");
  const { state, run, retry } = useReport();
  function selectMint(value: string) {
    setMint(value);
    setValidation("");
    void run({ mode: "live", mint: value });
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const value = mint.trim();
    if (!validMint(value)) {
      setValidation("请输入有效的 Solana mint 地址，不是代币名称或交易签名。");
      return;
    }
    setValidation("");
    void run({ mode: "live", mint: value });
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label={t("PoolScope 首页")}>
          <span className="brand-icon">◒</span> PoolScope
        </a>
        <div className="side-label">WORKSPACE</div>
        <div className="nav-item active">
          <span>▤</span> {t("流动性观察台")}{" "}
          <span className="nav-arrow">↗</span>
        </div>
        <div className="sidebar-note">
          <span className="pulse" /> SOLANA MAINNET
        </div>
        <div className="side-bottom">
          <span className="side-label">BUILT FOR LONG TAIL</span>
          <p>
            {t("把链上数据")} <br /> {t("变成可核对的洞察。")}
          </p>
          <span className="muted">Analytics · Data · Media</span>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div>
            <span className="muted">{t("研究工作台")}</span>
            <span className="slash">/</span>
            {t("池子分析")}
          </div>
          <div className="topbar-actions">
            <LanguageSwitch />
            <span className="pill">
              {t("只读分析")} <span className="dot" />
            </span>
          </div>
        </header>
        <div className="workspace">
          <section className="intro">
            <div className="eyebrow">UNDERSTAND THE LIQUIDITY</div>
            <h1>
              {t("看清流动性，")} <br className="mobile-break" />{" "}
              {t("让结论有据可查。")}
            </h1>
            <p>
              {t(
                "流动性是否集中在一个池？各池报价是否一致？从真实数据中找出可核对的答案。",
              )}
            </p>
          </section>
          <section className="query-panel" aria-label={t("代币查询")}>
            <form onSubmit={submit} noValidate>
              <label htmlFor="mint">
                {t("Solana 代币地址")} <span>Mint address</span>
              </label>
              <div className="search-row">
                <div className="input-wrap">
                  <span aria-hidden="true">⌕</span>
                  <input
                    id="mint"
                    value={mint}
                    onChange={(e) => {
                      setMint(e.target.value);
                      setValidation("");
                    }}
                    placeholder={t("粘贴 Solana mint 地址")}
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={Boolean(validation)}
                    aria-describedby={validation ? "mint-error" : "mint-help"}
                  />
                </div>
                <button className="primary" type="submit">
                  {state.status === "loading" ? t("查询中…") : t("分析代币")}{" "}
                  <span>↗</span>
                </button>
              </div>
              {validation && (
                <p className="field-error" id="mint-error" role="alert">
                  {t(validation)}
                </p>
              )}
              <div className="query-footer">
                <span id="mint-help">
                  {t("以地址识别资产，避免同名代币混淆")}
                </span>
                <div>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => selectMint(PYUSD_MINT)}
                  >
                    {t("查询 PYUSD ↗")}
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      selectMint(EXAMPLE_MINT);
                    }}
                  >
                    {t("查询 Wrapped SOL ↗")}
                  </button>
                  <span className="divider">/</span>
                  <button
                    type="button"
                    className="text-button muted"
                    onClick={() => {
                      setValidation("");
                      void run({ mode: "demo" });
                    }}
                  >
                    {t("查看模拟样本")}
                  </button>
                  <a className="text-button" href="#snapshot-compare">
                    {t("对比已导出快照 ↓")}
                  </a>
                </div>
              </div>
            </form>
          </section>
          <div aria-live="polite" aria-busy={state.status === "loading"}>
            {state.status === "idle" && (
              <section className="empty-start guided-start">
                <span className="eyebrow">START WITH A QUESTION</span>
                <h2>{t("从一个地址开始研究")}</h2>
                <p>{t("先读结论，再核查证据。")}</p>
                <ExampleCards onSelect={selectMint} />
              </section>
            )}
            {state.status === "loading" && (
              <section className="loading-state" role="status">
                <span className="spinner" />
                <h2>{t("正在获取池子数据")}</h2>
                <p>
                  {t(
                    "正在核对目标代币与池子关系，请稍候。可以提交另一个地址。",
                  )}
                </p>
              </section>
            )}
            {state.status === "error" && (
              <section className="error-state" role="alert">
                <span className="status-icon">!</span>
                <h2>{t("这次查询未完成")}</h2>
                <p>{t(state.error.message)}</p>
                {state.error.requestId && (
                  <code>
                    {t("请求编号：")}
                    {state.error.requestId}
                  </code>
                )}
                <button className="secondary" onClick={retry}>
                  {t("重新查询")}
                </button>
              </section>
            )}
          </div>
          {state.status === "success" && (
            <ReportView report={state.report} onRefresh={retry} />
          )}
          <SnapshotCompare />
          <footer className="page-footer">
            <span>
              POOLSCOPE / Research with evidence. ·{" "}
              <a href="/demo/">{t("观看演示")}</a> ·{" "}
              <a href="https://github.com/corn12138/poolscope">GitHub ↗</a>
            </span>
            <span>{t("只读快照 · 不连接钱包 · 手动刷新")}</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
