export type ApiKeyAuth = {
  type: "apiKey";
  apiKey: string;
};

export type JwtAuth = {
  type: "jwt";
  token: string;
};

export type TempTokenAuth = {
  type: "tempToken";
  token: string;
  refreshTempToken?: () => Promise<string>;
};

export type AuthConfig = ApiKeyAuth | JwtAuth | TempTokenAuth;

export type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

export type QueryValue = string | number | boolean | undefined | null;

export type QueryParams = Record<string, QueryValue>;

export interface RequestOptions<TBody = unknown> {
  method: HttpMethod;
  path: string;
  query?: QueryParams;
  body?: TBody;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  skipTempTokenRetry?: boolean;
}

export interface ClientConfig {
  baseUrl?: string;
  fetch?: typeof fetch;
  auth?: AuthConfig;
  userAgent?: string;
}
