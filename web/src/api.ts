import { reportSchema, type Query, type Report } from "./model";

export class QueryError extends Error {
  constructor(
    message: string,
    public requestId = "",
    public code = "UNKNOWN",
  ) {
    super(message);
  }
}
export async function fetchReport(
  query: Query,
  signal: AbortSignal,
): Promise<Report> {
  const path =
    query.mode === "demo"
      ? "/api/v1/demo"
      : `/api/v1/tokens/${encodeURIComponent(query.mint)}/pools`;
  const response = await fetch(path, {
    signal,
    headers: { Accept: "application/json" },
  });
  const requestId = response.headers.get("X-Request-ID") ?? "";
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new QueryError(
      "服务返回了无法解析的响应，请稍后重试。",
      requestId,
      "INVALID_RESPONSE",
    );
  }
  if (!response.ok) {
    const error =
      body && typeof body === "object" && "error" in body ? body.error : null;
    if (
      error &&
      typeof error === "object" &&
      "message" in error &&
      typeof error.message === "string"
    ) {
      throw new QueryError(
        error.message,
        requestId,
        "code" in error && typeof error.code === "string"
          ? error.code
          : "UNKNOWN",
      );
    }
    throw new QueryError("查询未完成，请稍后重试。", requestId);
  }
  const result = reportSchema.safeParse(body);
  if (!result.success)
    throw new QueryError(
      "响应字段不完整，暂时无法展示可靠结果。",
      requestId,
      "INVALID_RESPONSE",
    );
  if (
    query.mode === "live" &&
    (result.data.mint !== query.mint || result.data.cacheState === "demo")
  ) {
    throw new QueryError("返回数据与查询不匹配。", requestId, "MISMATCH");
  }
  return result.data;
}
