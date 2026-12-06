import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { EXAMPLE_MINT, type Report } from "./model";
import { PYUSD_MINT } from "./ExampleCards";
import { useReport } from "./useReport";
import { AddressActions } from "./AddressActions";
import { downloadText } from "./download";
import { pool, snapshot } from "./compare/__tests__/fixtures";

vi.mock("./download", () => ({ downloadText: vi.fn() }));
const report = (mint = PYUSD_MINT): Report => ({
  ...snapshot({
    mint,
    cacheState: "fresh",
    source: "CoinGecko API",
    symbol: "PYUSD",
    fetchedAt: new Date().toISOString(),
  }),
  mintEvidence: null,
  warnings: ["部分池子的流动性缺失，集中度仅基于已知值。"],
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  document.documentElement.lang = "zh-CN";
});
function english() {
  window.history.replaceState(null, "", "/?lang=en&case=pyusd#research");
}

describe("bilingual research workflow", () => {
  it("uses the reviewer URL, translates validation, and preserves unrelated URL state", () => {
    english();
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<App />);
    expect(document.documentElement.lang).toBe("en");
    fireEvent.change(
      screen.getByPlaceholderText("Paste a Solana mint address"),
      { target: { value: "SOL" } },
    );
    fireEvent.click(screen.getByRole("button", { name: /Analyze token/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("not a token name");
    fireEvent.click(screen.getByRole("button", { name: "中文" }));
    expect(screen.getByRole("alert")).toHaveTextContent("不是代币名称");
    expect(screen.getByDisplayValue("SOL")).toBeInTheDocument();
    expect(location.search).toContain("case=pyusd");
    expect(location.hash).toBe("#research");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("changes result language without refetching and exports unchanged raw evidence", async () => {
    english();
    const raw = report();
    const fetch = vi.fn().mockResolvedValue(Response.json(raw));
    vi.stubGlobal("fetch", fetch);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Query PYUSD ↗" }));
    await screen.findByRole("region", { name: "Reproducible research brief" });
    expect(fetch).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "中文" }));
    expect(
      screen.getByRole("region", { name: "可复核研究简报" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    fireEvent.click(screen.getByRole("button", { name: "↓ Export JSON" }));
    const exported = JSON.parse(vi.mocked(downloadText).mock.calls.at(-1)![0]);
    expect(exported.mint).toBe(PYUSD_MINT);
    expect(exported.warnings).toEqual(raw.warnings);
    expect(exported.pools).toEqual(raw.pools);
    expect(fetch).toHaveBeenCalledTimes(1);
    const text = document.body.textContent!.replace("中文", "");
    expect(text).not.toMatch(/\p{Script=Han}/u);
  });
  it("retains imported snapshots and comparison across language switches without uploads", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<App />);
    fireEvent.click(screen.getByText("快照对比"));
    await screen.findByLabelText("快照 A · 较早基线", { selector: "input" });
    for (const [label, name, data] of [
      ["快照 A · 较早基线", "a.json", snapshot()],
      [
        "快照 B · 较新观测",
        "b.json",
        snapshot({
          fetchedAt: "2026-12-04T01:00:00Z",
          pools: [{ ...pool(), liquidityUsd: "110" }],
        }),
      ],
    ] as const) {
      fireEvent.change(screen.getByLabelText(label, { selector: "input" }), {
        target: {
          files: [
            new File([JSON.stringify(data)], name, {
              type: "application/json",
            }),
          ],
        },
      });
    }
    await screen.findByRole("region", { name: /快照逐池差异表/ });
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(
      screen.getByRole("region", { name: /Per-pool snapshot comparison/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("a.json")).toBeInTheDocument();
    expect(screen.getByText("b.json")).toBeInTheDocument();
    expect(screen.getByText("+10.0000%")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each(["stale", "demo"] as const)(
    "keeps %s labels explicit in English",
    async (cacheState) => {
      english();
      const raw = {
        ...report(),
        cacheState,
        name: cacheState === "demo" ? "Wrapped SOL · 模拟样本" : "PYUSD",
        warnings:
          cacheState === "demo"
            ? ["这是用于交互验收的合成样本，不代表真实市场。"]
            : ["最新查询未成功，正在展示旧数据；获取时间未刷新。"],
      };
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(raw)));
      render(<App />);
      fireEvent.click(
        screen.getByRole("button", {
          name: cacheState === "demo" ? "Synthetic demo" : "Query PYUSD ↗",
        }),
      );
      await screen.findByRole("region", {
        name: "Reproducible research brief",
      });
      expect(document.body.textContent!.replace("中文", "")).not.toMatch(
        /\p{Script=Han}/u,
      );
      expect(
        screen.getByText(
          cacheState === "demo"
            ? "Synthetic sample · Not market data"
            : "Old snapshot · Refresh needed",
        ),
      ).toBeInTheDocument();
    },
  );
  it("remains usable if preference storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(
      screen.getByRole("button", { name: /Analyze token/ }),
    ).toBeInTheDocument();
  });
  it("translates an unknown timeout outcome and retries only on a user action", async () => {
    english();
    const fetch = vi.fn().mockImplementation(() =>
      Promise.resolve(
        Response.json(
          {
            error: {
              code: "UPSTREAM_TIMEOUT",
              message: "查询超时，数据结果未知。请稍后重试。",
            },
          },
          { status: 504, headers: { "X-Request-ID": "test-request" } },
        ),
      ),
    );
    vi.stubGlobal("fetch", fetch);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Query PYUSD ↗" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "result is unknown",
    );
    expect(screen.getByText(/test-request/)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  });
});

describe("interaction integrity", () => {
  it("coalesces repeated clicks while allowing a later manual refresh", async () => {
    let resolve!: (value: Response) => void;
    const fetch = vi.fn().mockImplementation(
      () =>
        new Promise<Response>((r) => {
          resolve = r;
        }),
    );
    vi.stubGlobal("fetch", fetch);
    const { result } = renderHook(useReport);
    act(() => {
      void result.current.run({ mode: "live", mint: EXAMPLE_MINT });
      void result.current.run({ mode: "live", mint: EXAMPLE_MINT });
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    await act(async () => resolve(Response.json(report(EXAMPLE_MINT))));
    act(() => result.current.retry());
    expect(fetch).toHaveBeenCalledTimes(2);
    await act(async () => resolve(Response.json(report(EXAMPLE_MINT))));
  });
  it("does not attach a late clipboard confirmation to a different mint", async () => {
    let resolve!: () => void;
    const writeText = vi.fn().mockImplementation(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const view = render(<AddressActions address={EXAMPLE_MINT} />);
    fireEvent.click(screen.getByRole("button", { name: "复制完整 mint 地址" }));
    view.rerender(<AddressActions address={PYUSD_MINT} />);
    await act(async () => resolve());
    expect(screen.queryByText("已复制")).not.toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(EXAMPLE_MINT);
  });
  it("offers the full selectable address after clipboard rejection", async () => {
    vi.stubGlobal("navigator", {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    render(<AddressActions address={PYUSD_MINT} />);
    fireEvent.click(screen.getByRole("button", { name: "复制完整 mint 地址" }));
    expect(await screen.findByText(/复制失败/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("完整地址"));
    expect(screen.getByText(PYUSD_MINT)).toBeVisible();
  });
});
