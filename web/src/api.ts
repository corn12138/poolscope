import type { Query, Report } from "./model";
import { readResponse, retryDeadline } from "./response";

export class QueryError extends Error {
  constructor(
    message: string,
    public requestId = "",
    public code = "UNKNOWN",
    public retryAt = 0,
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
  // Start both together: validation must not add a network waterfall, while
  // visitors who only read the landing page need no schema runtime.
  const [response, { reportSchema }] = await Promise.all([
    fetch(path, { signal, headers: { Accept: "application/json" } }),
    import("./model").catch(() => {
      throw new QueryError(
        "页面资源加载失败，请重新加载页面后再试。当前结果和已导入文件将清空。",
        "",
        "ASSET_LOAD",
      );
    }),
  ]);
  const requestId = response.headers.get("X-Request-ID") ?? "";
  const retryAt =
    response.status === 429
      ? retryDeadline(response.headers.get("Retry-After"))
      : 0;
  let body: unknown;
  try {
    body = await readResponse(response);
  } catch {
    throw new QueryError(
      "服务返回了无法解析的响应，请稍后重试。",
      requestId,
      "INVALID_RESPONSE",
      retryAt,
    );
  }
  if (!response.ok) {
    const error =
      body && typeof body === "object" && "error" in body ? body.error : null;
    if (
      error &&
      typeof error === "object" &&
      "message" in error &&
      typeof error.message === "string" &&
      error.message.length <= 500
    ) {
      throw new QueryError(
        error.message,
        requestId,
        "code" in error && typeof error.code === "string"
          ? error.code
          : "UNKNOWN",
        retryAt,
      );
    }
    throw new QueryError(
      "查询未完成，请稍后重试。",
      requestId,
      "UNKNOWN",
      retryAt,
    );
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
