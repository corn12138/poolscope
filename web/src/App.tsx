import { useState, type FormEvent } from "react";
import { EXAMPLE_MINT, validMint } from "./model";
import { useReport } from "./useReport";
import { ReportView } from "./ReportView";
import { SnapshotCompare } from "./compare/SnapshotCompare";

export default function App() {
  const [mint, setMint] = useState("");
  const [validation, setValidation] = useState("");
  const { state, run, retry } = useReport();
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
        <a className="brand" href="/" aria-label="PoolScope 首页">
          <span className="brand-icon">◒</span> PoolScope
        </a>
        <div className="side-label">WORKSPACE</div>
        <div className="nav-item active">
          <span>▤</span> 流动性观察台 <span className="nav-arrow">↗</span>
        </div>
        <div className="sidebar-note">
          <span className="pulse" /> SOLANA MAINNET
        </div>
        <div className="side-bottom">
          <span className="side-label">BUILT FOR LONG TAIL</span>
          <p>
            把链上数据
            <br />
            变成可核对的洞察。
          </p>
          <span className="muted">Analytics · Data · Media</span>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div>
            <span className="muted">研究工作台</span>
            <span className="slash">/</span>池子分析
          </div>
          <span className="pill">
            只读分析 <span className="dot" />
          </span>
        </header>
        <div className="workspace">
          <section className="intro">
            <div className="eyebrow">UNDERSTAND THE LIQUIDITY</div>
            <h1>
              同一个代币，
              <br className="mobile-break" />
              看清不同的报价。
            </h1>
            <p>
              核对池间价格、流动性分布与数据来源。让每个数字，都有可解释的依据。
            </p>
          </section>
          <section className="query-panel" aria-label="代币查询">
            <form onSubmit={submit} noValidate>
              <label htmlFor="mint">
                Solana 代币地址 <span>Mint address</span>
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
                    placeholder="粘贴 Solana mint 地址"
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={Boolean(validation)}
                    aria-describedby={validation ? "mint-error" : "mint-help"}
                  />
                </div>
                <button className="primary" type="submit">
                  {state.status === "loading" ? "查询中…" : "分析代币"}{" "}
                  <span>↗</span>
                </button>
              </div>
              {validation && (
                <p className="field-error" id="mint-error" role="alert">
                  {validation}
                </p>
              )}
              <div className="query-footer">
                <span id="mint-help">以地址识别资产，避免同名代币混淆</span>
                <div>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      setMint(EXAMPLE_MINT);
                      setValidation("");
                      void run({ mode: "live", mint: EXAMPLE_MINT });
                    }}
                  >
                    查询 Wrapped SOL ↗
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
                    查看模拟样本
                  </button>
                  <a className="text-button" href="#snapshot-compare">
                    对比已导出快照 ↓
                  </a>
                </div>
              </div>
            </form>
          </section>
          <div aria-live="polite" aria-busy={state.status === "loading"}>
            {state.status === "idle" && (
              <section className="empty-start">
                <div className="orb">◎</div>
                <h2>从一个地址开始研究</h2>
                <p>查询后会展示池子比较、流动性集中度和数据质量提示。</p>
                <div className="capabilities">
                  <span>01 / 核对目标代币</span>
                  <span>02 / 比较池间报价</span>
                  <span>03 / 追溯数据来源</span>
                </div>
              </section>
            )}
            {state.status === "loading" && (
              <section className="loading-state" role="status">
                <span className="spinner" />
                <h2>正在获取池子数据</h2>
                <p>正在核对目标代币与池子关系，请稍候。可以提交另一个地址。</p>
              </section>
            )}
            {state.status === "error" && (
              <section className="error-state" role="alert">
                <span className="status-icon">!</span>
                <h2>这次查询未完成</h2>
                <p>{state.error.message}</p>
                {state.error.requestId && (
                  <code>请求编号：{state.error.requestId}</code>
                )}
                <button className="secondary" onClick={retry}>
                  重新查询
                </button>
              </section>
            )}
          </div>
          {state.status === "success" && (
            <ReportView report={state.report} onRefresh={retry} />
          )}
          <SnapshotCompare />
          <footer className="page-footer">
            <span>POOLSCOPE / Research with evidence.</span>
            <span>只读快照 · 不连接钱包 · 手动刷新</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
