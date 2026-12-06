export const MAX_RESPONSE_BYTES = 256 * 1024;

export function retryDeadline(value: string | null, now = Date.now()): number {
  const seconds = value && /^\d+$/.test(value) ? Number(value) : NaN;
  const date =
    value && /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), .+ GMT$/.test(value)
      ? Date.parse(value)
      : NaN;
  const delay = Number.isFinite(seconds)
    ? seconds * 1000
    : Number.isFinite(date)
      ? date - now
      : 60_000;
  return now + Math.max(0, Math.min(delay, 86_400_000));
}

export async function readResponse(response: Response): Promise<unknown> {
  if (!response.headers.get("content-type")?.includes("application/json")) {
    await response.body?.cancel();
    throw new Error("Expected JSON");
  }
  const declared = Number(response.headers.get("content-length"));
  if (declared > MAX_RESPONSE_BYTES) {
    await response.body?.cancel();
    throw new Error("Response exceeds limit");
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Missing response body");
  const decoder = new TextDecoder();
  let bytes = 0,
    text = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      // Content-Length can be absent or describe compressed bytes. Enforce the
      // limit on the decoded stream before allocating/parsing a JSON document.
      if (bytes > MAX_RESPONSE_BYTES) throw new Error("Response exceeds limit");
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return JSON.parse(text);
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
