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
import { EXAMPLE_MINT, validMint } from "./model";
import { useReport } from "./useReport";
import { fetchReport } from "./api";

const sample = (mint: string) => ({
  mint,
  symbol: "SOL",
  name: "Wrapped SOL",
  pools: [],
  source: "GeckoTerminal",
  sourceUrl: "https://www.geckoterminal.com/",
  fetchedAt: "2026-12-04T00:00:00Z",
  cacheState: "live",
  referencePool: "",
  referencePrice: null,
  totalLiquidity: null,
  topSharePct: null,
  maxDeviationPct: null,
  warnings: [],
  sampleLimit: 20,
  mintEvidence: null,
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("query correctness", () => {
  it("reports timeout as unknown and does not automatically retry", async () => {
    vi.useFakeTimers();
    const fetch = vi.fn(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        }),
    );
    vi.stubGlobal("fetch", fetch);
    const { result } = renderHook(useReport);
    act(() => {
      void result.current.run({ mode: "live", mint: EXAMPLE_MINT });
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(12_000);
    });
    expect(result.current.state.status).toBe("error");
    if (result.current.state.status === "error")
      expect(result.current.state.error.message).toContain("结果未知");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("rejects invalid decoded address lengths", () => {
    expect(validMint(EXAMPLE_MINT)).toBe(true);
    expect(validMint("1".repeat(33))).toBe(false);
    expect(validMint("0".repeat(32))).toBe(false);
  });
  it("does not request the API for invalid form input", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<App />);
    fireEvent.change(screen.getByLabelText(/Solana 代币地址/), {
      target: { value: "SOL" },
    });
    fireEvent.click(screen.getByRole("button", { name: /分析代币/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("mint 地址");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("keeps the latest query even when an older request completes late", async () => {
    const pending: ((r: Response) => void)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>((resolve) => pending.push(resolve))),
    );
    const { result } = renderHook(useReport);
    act(() => {
      void result.current.run({ mode: "live", mint: EXAMPLE_MINT });
    });
    const second = "11111111111111111111111111111111";
    act(() => {
      void result.current.run({ mode: "live", mint: second });
    });
    await act(async () => {
      pending[1](Response.json(sample(second)));
    });
    await act(async () => {
      pending[0](Response.json(sample(EXAMPLE_MINT)));
    });
    expect(result.current.state.status).toBe("success");
    if (result.current.state.status === "success")
      expect(result.current.state.report.mint).toBe(second);
  });
  it("shows empty coverage without claiming the token does not exist", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(sample(EXAMPLE_MINT))),
    );
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /查询 Wrapped SOL/ }));
    expect(await screen.findByText("暂无已收录池子")).toBeInTheDocument();
    expect(screen.getByText(/不代表代币不存在/)).toBeInTheDocument();
  });
  it("does not substitute demo data after a network failure", async () => {
    const fetch = vi.fn(async () => {
      throw new TypeError("offline");
    });
    vi.stubGlobal("fetch", fetch);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /查询 Wrapped SOL/ }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("网络连接失败"),
    );
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("模拟样本 · 非真实行情")).not.toBeInTheDocument();
  });
  it("rejects malformed JSON contracts and mismatched mint results", async () => {
    const signal = new AbortController().signal;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ pools: [] })),
    );
    await expect(
      fetchReport({ mode: "live", mint: EXAMPLE_MINT }, signal),
    ).rejects.toThrow("响应字段不完整");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(sample("another-mint"))),
    );
    await expect(
      fetchReport({ mode: "live", mint: EXAMPLE_MINT }, signal),
    ).rejects.toThrow("返回数据与查询不匹配");
  });
  it("aborts the active request when unmounted", () => {
    let signal: AbortSignal | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn((_url, init) => {
        signal = init.signal;
        return new Promise(() => {});
      }),
    );
    const { result, unmount } = renderHook(useReport);
    act(() => {
      void result.current.run({ mode: "live", mint: EXAMPLE_MINT });
    });
    unmount();
    expect(signal?.aborted).toBe(true);
  });
});
