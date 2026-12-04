import { useCallback, useEffect, useRef, useState } from "react";
import { fetchReport, QueryError } from "./api";
import type { Query, Report } from "./model";

type State =
  | { status: "idle" }
  | { status: "loading"; query: Query }
  | { status: "success"; report: Report }
  | { status: "error"; error: QueryError };

export function useReport() {
  const [state, setState] = useState<State>({ status: "idle" });
  const current = useRef<{ id: number; controller?: AbortController }>({
    id: 0,
  });
  const last = useRef<Query | null>(null);
  useEffect(
    () => () => {
      current.current.id++;
      current.current.controller?.abort();
    },
    [],
  );

  const run = useCallback(async (query: Query) => {
    current.current.controller?.abort();
    const id = ++current.current.id;
    const controller = new AbortController();
    current.current.controller = controller;
    last.current = query;
    setState({ status: "loading", query });
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 12_000);
    try {
      const report = await fetchReport(query, controller.signal);
      // Aborting fetch is insufficient if a transport or test double has already
      // resolved; the generation also protects against late JSON parsing/results.
      if (id === current.current.id) setState({ status: "success", report });
    } catch (error) {
      if (id !== current.current.id) return;
      if (controller.signal.aborted && !timedOut) return;
      setState({
        status: "error",
        error: timedOut
          ? new QueryError(
              "查询超时，结果未知。可以重新查询，不代表链上操作失败。",
              "",
              "TIMEOUT",
            )
          : error instanceof QueryError
            ? error
            : new QueryError("网络连接失败，请检查网络后重试。"),
      });
    } finally {
      window.clearTimeout(timer);
    }
  }, []);
  const retry = useCallback(() => {
    if (last.current) void run(last.current);
  }, [run]);
  return { state, run, retry };
}
