import { useCallback, useEffect, useRef, useState } from "react";
import { fetchReport, QueryError } from "./api";
import type { Query, Report } from "./model";
import { useCooldown } from "./useCooldown";

export type QueryState =
  | { status: "idle" }
  | { status: "cancelled" }
  | { status: "loading"; query: Query }
  | { status: "success"; report: Report }
  | { status: "error"; error: QueryError };

export function useReport() {
  const [state, setState] = useState<QueryState>({ status: "idle" });
  const [retryAt, setRetryAt] = useState(0);
  const retryUntil = useRef(0);
  const cooldown = useCooldown(retryAt);
  const current = useRef<{
    id: number;
    controller?: AbortController;
    pending?: boolean;
    key?: string;
    timer?: number;
  }>({
    id: 0,
  });
  const last = useRef<Query | null>(null);
  useEffect(
    () => () => {
      current.current.id++;
      current.current.controller?.abort();
      window.clearTimeout(current.current.timer);
    },
    [],
  );

  const run = useCallback(async (query: Query) => {
    // Guard the shared action as well as buttons: Enter and other query entry
    // points must respect the same server-provided retry window.
    if (Date.now() < retryUntil.current) return;
    const key = query.mode === "demo" ? "demo" : query.mint;
    // Repeated clicks on one in-flight query should not restart the deadline
    // or consume another quota slot. A different mint still replaces it.
    if (current.current.pending && current.current.key === key) return;
    current.current.controller?.abort();
    window.clearTimeout(current.current.timer);
    const id = ++current.current.id;
    const controller = new AbortController();
    current.current.controller = controller;
    current.current.key = key;
    current.current.pending = true;
    last.current = query;
    setState({ status: "loading", query });
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 12_000);
    current.current.timer = timer;
    try {
      const report = await fetchReport(query, controller.signal);
      // Aborting fetch is insufficient if a transport or test double has already
      // resolved; the generation also protects against late JSON parsing/results.
      if (id === current.current.id) setState({ status: "success", report });
    } catch (error) {
      if (id !== current.current.id) return;
      if (controller.signal.aborted && !timedOut) return;
      if (error instanceof QueryError && error.retryAt > Date.now()) {
        retryUntil.current = error.retryAt;
        setRetryAt(error.retryAt);
      }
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
      controller.abort();
      if (id === current.current.id) current.current.pending = false;
    }
  }, []);
  const retry = useCallback(() => {
    if (last.current) void run(last.current);
  }, [run]);
  const cancel = useCallback(() => {
    current.current.id++;
    current.current.pending = false;
    current.current.controller?.abort();
    window.clearTimeout(current.current.timer);
    setState({ status: "cancelled" });
  }, []);
  return { state, run, retry, cancel, cooldown };
}
