import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SnapshotCompare } from "../SnapshotCompare";
import { useSnapshotFile } from "../useSnapshotFile";
import { MAX_SNAPSHOT_BYTES } from "../snapshot";
import { snapshot } from "./fixtures";

afterEach(() => vi.unstubAllGlobals());
const file = (name: string, content = JSON.stringify(snapshot())) =>
  new File([content], name, { type: "application/json" });

describe("local comparison workflow", () => {
  it("reads two files without fetch, shows coverage and clears only its own slot", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<SnapshotCompare />);
    fireEvent.click(screen.getByText("快照对比"));
    await screen.findByLabelText("快照 A · 较早基线", { selector: "input" });
    fireEvent.change(
      screen.getByLabelText("快照 A · 较早基线", { selector: "input" }),
      {
        target: { files: [file("a.json")] },
      },
    );
    fireEvent.change(
      screen.getByLabelText("快照 B · 较新观测", { selector: "input" }),
      {
        target: {
          files: [
            file(
              "b.json",
              JSON.stringify(snapshot({ fetchedAt: "2026-12-04T01:00:00Z" })),
            ),
          ],
        },
      },
    );
    expect(
      await screen.findByRole("region", { name: /快照逐池差异表/ }),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "清空快照 A · 较早基线" }),
    );
    expect(
      screen.queryByRole("region", { name: /快照逐池差异表/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("b.json")).toBeInTheDocument();
  });
  it("replaces an earlier valid selection with an explicit error", async () => {
    const { result } = renderHook(useSnapshotFile);
    act(() => result.current.load(file("good.json")));
    await waitFor(() => expect(result.current.state.status).toBe("ready"));
    act(() => result.current.load(file("bad.json", "not-json")));
    await waitFor(() => expect(result.current.state.status).toBe("error"));
    expect(result.current.state).not.toHaveProperty("snapshot");
  });
  it("rejects oversized files before creating a reader", () => {
    const Reader = vi.fn();
    vi.stubGlobal("FileReader", Reader);
    const { result } = renderHook(useSnapshotFile);
    act(() =>
      result.current.load(
        file("large.json", "x".repeat(MAX_SNAPSHOT_BYTES + 1)),
      ),
    );
    expect(Reader).not.toHaveBeenCalled();
    expect(result.current.state.status).toBe("error");
  });
  it("cancels old reads and ignores queued callbacks after replacement or unmount", () => {
    class Reader {
      static LOADING = 1;
      static instances: Reader[] = [];
      readyState = 0;
      result = "";
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      abort = vi.fn(() => {
        this.readyState = 2;
      });
      readAsText = vi.fn(() => {
        this.readyState = 1;
      });
      constructor() {
        Reader.instances.push(this);
      }
    }
    vi.stubGlobal("FileReader", Reader);
    const { result, unmount } = renderHook(useSnapshotFile);
    act(() => result.current.load(file("a.json")));
    const first = Reader.instances[0],
      lateCallback = first.onload!;
    act(() => result.current.load(file("b.json")));
    expect(first.abort).toHaveBeenCalledOnce();
    first.result = JSON.stringify(snapshot());
    act(() => lateCallback());
    expect(result.current.state).toMatchObject({
      status: "loading",
      name: "b.json",
    });
    const second = Reader.instances[1];
    second.result = JSON.stringify(
      snapshot({ fetchedAt: "2026-12-04T01:00:00Z" }),
    );
    act(() => second.onload!());
    expect(result.current.state).toMatchObject({
      status: "ready",
      name: "b.json",
    });
    act(() => result.current.load(file("c.json")));
    const third = Reader.instances[2],
      afterUnmount = third.onload!;
    unmount();
    expect(third.abort).toHaveBeenCalledOnce();
    expect(third.onload).toBeNull();
    act(() => afterUnmount());
  });
});
