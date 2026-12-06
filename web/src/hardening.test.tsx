import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import App from "./App";
import { fetchReport } from "./api";
import { EXAMPLE_MINT, reportSchema } from "./model";
import { MAX_RESPONSE_BYTES, readResponse, retryDeadline } from "./response";
import { useReport } from "./useReport";
import { snapshot } from "./compare/__tests__/fixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("rejects oversized streaming JSON and cancels before consuming the rest", async () => {
  const cancel = vi.fn();
  let pulls = 0;
  const response = new Response(
    new ReadableStream({
      pull(controller) {
        pulls++;
        controller.enqueue(new Uint8Array(32 * 1024));
      },
      cancel,
    }),
    { headers: { "Content-Type": "application/json" } },
  );
  await expect(readResponse(response)).rejects.toThrow("exceeds limit");
  expect(cancel).toHaveBeenCalledOnce();
  expect(pulls).toBeLessThanOrEqual(MAX_RESPONSE_BYTES / (32 * 1024) + 2);
});

it("rejects declared oversized bodies and HTML without parsing them", async () => {
  const cases: HeadersInit[] = [
    {
      "Content-Type": "application/json",
      "Content-Length": `${MAX_RESPONSE_BYTES + 1}`,
    },
    { "Content-Type": "text/html" },
  ];
  for (const headers of cases) {
    await expect(
      readResponse(new Response("{}", { headers })),
    ).rejects.toThrow();
  }
  expect(await readResponse(Response.json({ unicode: "池子 🌊" }))).toEqual({
    unicode: "池子 🌊",
  });
});

it("bounds live metadata independently of provider normalization", () => {
  const report = { ...snapshot(), mintEvidence: null };
  expect(reportSchema.safeParse(report).success).toBe(true);
  expect(
    reportSchema.safeParse({ ...report, name: "x".repeat(301) }).success,
  ).toBe(false);
  expect(
    reportSchema.safeParse({
      ...report,
      pools: [{ ...report.pools[0], dex: "x".repeat(101) }],
    }).success,
  ).toBe(false);
});

it("uses both Retry-After formats with a bounded fallback", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  expect(retryDeadline("30", now)).toBe(now + 30_000);
  expect(retryDeadline("Sat, 05 Dec 2026 12:01:00 GMT", now)).toBe(
    now + 60_000,
  );
  expect(retryDeadline("-1", now)).toBe(now + 60_000);
  expect(retryDeadline(null, now)).toBe(now + 60_000);
  expect(retryDeadline("9999999", now)).toBe(now + 86_400_000);
});

it("retains the retry window even for a non-JSON 429 response", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response("proxy busy", {
        status: 429,
        headers: { "Content-Type": "text/plain", "Retry-After": "20" },
      }),
    ),
  );
  await expect(
    fetchReport({ mode: "demo" }, new AbortController().signal),
  ).rejects.toMatchObject({
    code: "INVALID_RESPONSE",
    retryAt: expect.any(Number),
  });
});

it("guards every query path during cooldown and never fetches automatically at expiry", async () => {
  vi.useFakeTimers();
  const fetch = vi.fn().mockImplementation(async () =>
    Response.json(
      {
        error: {
          code: "RATE_LIMIT",
          message: "请求较多，请一分钟后重试。",
        },
      },
      { status: 429, headers: { "Retry-After": "2" } },
    ),
  );
  vi.stubGlobal("fetch", fetch);
  const { result } = renderHook(useReport);
  await act(async () => {
    await result.current.run({ mode: "live", mint: EXAMPLE_MINT });
  });
  expect(result.current.cooldown).toBe(2);
  await act(async () => {
    result.current.retry();
    await result.current.run({ mode: "demo" });
    await result.current.run({
      mode: "live",
      mint: "11111111111111111111111111111111",
    });
    await vi.advanceTimersByTimeAsync(2000);
  });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(result.current.cooldown).toBe(0);
  await act(async () => {
    result.current.retry();
  });
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("ignores a late success after the user stops waiting, then permits a new query", async () => {
  const replies: ((value: Response) => void)[] = [];
  const signals: AbortSignal[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((_url, init) => {
      signals.push(init.signal);
      return new Promise<Response>((resolve) => replies.push(resolve));
    }),
  );
  const { result } = renderHook(useReport);
  act(() => {
    void result.current.run({ mode: "live", mint: EXAMPLE_MINT });
  });
  act(() => result.current.cancel());
  expect(signals[0].aborted).toBe(true);
  const report = { ...snapshot(), mint: EXAMPLE_MINT, mintEvidence: null };
  await act(async () => replies[0](Response.json(report)));
  expect(result.current.state.status).toBe("cancelled");
  act(() => result.current.retry());
  await act(async () => replies[1](Response.json(report)));
  expect(result.current.state.status).toBe("success");
});

it("focuses invalid input and opens the comparison from the shortcut", async () => {
  vi.stubGlobal("fetch", vi.fn());
  render(<App />);
  const input = screen.getByLabelText(/Solana 代币地址/);
  fireEvent.change(input, { target: { value: "SOL" } });
  fireEvent.click(screen.getByRole("button", { name: /分析代币/ }));
  expect(input).toHaveFocus();
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("link", { name: /对比已导出快照/ }));
  expect(document.querySelector("#snapshot-compare")).toHaveAttribute("open");
  expect(
    await screen.findByLabelText("快照 A · 较早基线", { selector: "input" }),
  ).toBeVisible();
});

it("distinguishes a missing deployment chunk from a provider failure", async () => {
  vi.doMock("./model", () => {
    throw new Error("Missing deployment asset");
  });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({})));
  try {
    await expect(
      fetchReport({ mode: "demo" }, new AbortController().signal),
    ).rejects.toMatchObject({ code: "ASSET_LOAD" });
  } finally {
    vi.doUnmock("./model");
  }
});
