import { useEffect, useRef, useState } from "react";
import { MAX_SNAPSHOT_BYTES, parseSnapshot, type Snapshot } from "./snapshot";

export type FileState =
  | { status: "empty" }
  | { status: "loading"; name: string }
  | { status: "error"; name: string; message: string }
  | { status: "ready"; name: string; snapshot: Snapshot };

export function useSnapshotFile() {
  const [state, setState] = useState<FileState>({ status: "empty" });
  const active = useRef<FileReader | null>(null);
  function cancel() {
    const reader = active.current;
    active.current = null;
    if (reader) {
      reader.onload = reader.onerror = reader.onabort = null;
      if (reader.readyState === FileReader.LOADING) reader.abort();
    }
  }
  useEffect(() => cancel, []);
  function clear() {
    cancel();
    setState({ status: "empty" });
  }
  function load(file: File) {
    cancel();
    if (file.size > MAX_SNAPSHOT_BYTES) {
      setState({
        status: "error",
        name: file.name,
        message: "文件超过 1 MiB，未读取。请选择单份 PoolScope JSON 快照。",
      });
      return;
    }
    const reader = new FileReader();
    active.current = reader;
    setState({ status: "loading", name: file.name });
    // Identity guards cover queued callbacks even after abort. Invalid new files
    // replace the old slot instead of leaving a successful old comparison shown.
    reader.onload = () => {
      if (active.current !== reader) return;
      try {
        if (typeof reader.result !== "string")
          throw new Error("文件读取结果无效。");
        const snapshot = parseSnapshot(reader.result);
        setState({ status: "ready", name: file.name, snapshot });
      } catch (error) {
        setState({
          status: "error",
          name: file.name,
          message: error instanceof Error ? error.message : "无法读取快照。",
        });
      } finally {
        cancel();
      }
    };
    reader.onerror = () => {
      if (active.current !== reader) return;
      setState({
        status: "error",
        name: file.name,
        message: "文件读取失败，请重新选择。",
      });
      cancel();
    };
    reader.readAsText(file);
  }
  return { state, load, clear };
}
