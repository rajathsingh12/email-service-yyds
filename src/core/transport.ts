import { buildAuthHeaders } from "./auth";
import { ApiError } from "./errors";
import type { ClientConfig, RequestOptions, TempTokenAuth } from "./types";

type SuccessEnvelope<T> = {
  success: boolean;
  data: T;
  error?: string;
  errorCode?: string;
};

function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, unknown>,
): string {
  const url = new URL(
    path.replace(/^\//, ""),
    baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`,
  );

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) {
        continue;
      }
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

export class Transport {
  private baseUrl: string;
  private fetchImpl: typeof fetch;
  private auth?: ClientConfig["auth"];
  private userAgent?: string;

  constructor(config: ClientConfig = {}) {
    this.baseUrl = config.baseUrl ?? "https://maliapi.215.im/v1";
    this.fetchImpl = config.fetch ?? fetch;
    this.auth = config.auth;
    this.userAgent = config.userAgent;
  }

  async request<TResponse, TBody = unknown>(
    options: RequestOptions<TBody>,
  ): Promise<TResponse> {
    const url = buildUrl(this.baseUrl, options.path, options.query);
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...buildAuthHeaders(this.auth),
      ...options.headers,
    };

    if (this.userAgent) {
      headers["User-Agent"] = this.userAgent;
    }

    const init: RequestInit = {
      method: options.method,
      headers,
      signal: options.signal,
    };

    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(options.body);
    }

    const response = await this.fetchImpl(url, init);

    if (response.ok) {
      if (response.status === 204) {
        return undefined as TResponse;
      }

      const text = await response.text();
      if (!text) {
        return undefined as TResponse;
      }

      const payload = JSON.parse(text) as TResponse | SuccessEnvelope<TResponse>;

      if (
        payload &&
        typeof payload === "object" &&
        "success" in payload &&
        typeof payload.success === "boolean"
      ) {
        if (!payload.success) {
          throw new ApiError({
            status: response.status,
            error: payload.error ?? response.statusText,
            errorCode: payload.errorCode,
            payload,
          });
        }

        return payload.data as TResponse;
      }

      return payload as TResponse;
    }

    if (
      response.status === 401 &&
      !options.skipTempTokenRetry &&
      this.auth?.type === "tempToken" &&
      this.auth.refreshTempToken
    ) {
      const freshToken = await this.auth.refreshTempToken();
      this.auth = { ...(this.auth as TempTokenAuth), token: freshToken };

      return this.request<TResponse, TBody>({
        ...options,
        skipTempTokenRetry: true,
      });
    }

    const text = await response.text();
    const payload = text ? JSON.parse(text) : undefined;
    const retryAfterHeader = response.headers.get("Retry-After");

    throw new ApiError({
      status: response.status,
      error: payload?.error ?? response.statusText,
      errorCode: payload?.errorCode,
      retryAfter: retryAfterHeader ? Number(retryAfterHeader) : undefined,
      payload,
    });
  }
}
