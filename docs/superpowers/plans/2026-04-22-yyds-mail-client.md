# YYDS Mail TypeScript SDK Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a reusable TypeScript SDK for the public YYDS Mail API documented in `https://maliapi.215.im/v1/llms.txt`, including API-key, JWT, and temp-token auth plus typed methods for public, accounts, messages, and webhooks endpoints.

**Architecture:** Use a small resource-oriented SDK built around one transport layer that owns auth, request execution, error parsing, and temp-token retry behavior. Keep response models conservative, expose a `rawRequest()` escape hatch, and verify each endpoint through unit tests that assert HTTP method, path, query string, and request body mapping.

**Tech Stack:** TypeScript, Node 18+, native `fetch`, `tsup`, `vitest`

---

## File Structure

Create and modify these files during implementation:

- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsup.config.ts`
- Create: `vitest.config.ts`
- Create: `.gitignore`
- Create: `README.md`
- Create: `src/index.ts`
- Create: `src/client.ts`
- Create: `src/core/types.ts`
- Create: `src/core/auth.ts`
- Create: `src/core/errors.ts`
- Create: `src/core/transport.ts`
- Create: `src/resources/public.ts`
- Create: `src/resources/accounts.ts`
- Create: `src/resources/messages.ts`
- Create: `src/resources/webhooks.ts`
- Create: `src/types/public.ts`
- Create: `src/types/accounts.ts`
- Create: `src/types/messages.ts`
- Create: `src/types/webhooks.ts`
- Create: `tests/core/auth.test.ts`
- Create: `tests/core/transport.test.ts`
- Create: `tests/client.test.ts`
- Create: `tests/resources/public.test.ts`
- Create: `tests/resources/accounts.test.ts`
- Create: `tests/resources/messages.test.ts`
- Create: `tests/resources/webhooks.test.ts`
- Create: `examples/basic-api-key.ts`
- Create: `examples/temp-inbox.ts`

File responsibilities:

- `src/client.ts` wires resource classes to one transport instance.
- `src/core/*` owns auth header generation, error normalization, shared config types, and request execution.
- `src/resources/*` maps typed SDK methods to exact HTTP requests.
- `src/types/*` holds conservative request and response interfaces per resource.
- `tests/resources/*` verifies endpoint coverage from `llms.txt`.
- `README.md` and `examples/*` provide reusable SDK usage guidance.

## Task 1: Bootstrap The Package And Tooling

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsup.config.ts`
- Create: `vitest.config.ts`
- Create: `.gitignore`
- Create: `src/index.ts`
- Create: `tests/client.test.ts`

- [ ] **Step 1: Initialize the repository and package scaffold**

Run:

```bash
git init
npm init -y
mkdir -p src/core src/resources src/types tests/core tests/resources examples
```

Expected:

```text
Initialized empty Git repository
Wrote to package.json
```

- [ ] **Step 2: Replace `package.json` with the SDK package definition**

Write `package.json`:

```json
{
  "name": "yyds-mail-client",
  "version": "0.1.0",
  "description": "Reusable TypeScript SDK for the public YYDS Mail API",
  "license": "MIT",
  "type": "module",
  "main": "./dist/index.cjs",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js",
      "require": "./dist/index.cjs"
    }
  },
  "files": [
    "dist",
    "README.md"
  ],
  "engines": {
    "node": ">=18"
  },
  "scripts": {
    "build": "tsup",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "tsup": "^8.2.4",
    "typescript": "^5.8.3",
    "vitest": "^3.2.4"
  }
}
```

- [ ] **Step 3: Add TypeScript and build configuration**

Write `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "declaration": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "rootDir": ".",
    "types": ["node"]
  },
  "include": ["src", "tests", "examples", "tsup.config.ts", "vitest.config.ts"]
}
```

Write `tsup.config.ts`:

```ts
import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "node18"
});
```

Write `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"]
  }
});
```

Write `.gitignore`:

```gitignore
node_modules
dist
.DS_Store
coverage
```

- [ ] **Step 4: Write the failing export smoke test**

Write `tests/client.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { YydsMailClient } from "../src/index";

describe("YydsMailClient", () => {
  it("exports the main client class", () => {
    expect(YydsMailClient).toBeTypeOf("function");
  });
});
```

Write `src/index.ts`:

```ts
export { YydsMailClient } from "./client";
```

- [ ] **Step 5: Run the smoke test to verify it fails**

Run:

```bash
npm install
npm test -- tests/client.test.ts
```

Expected:

```text
FAIL  tests/client.test.ts
Error: Cannot find module './client'
```

- [ ] **Step 6: Add the minimal `client.ts` implementation**

Write `src/client.ts`:

```ts
export class YydsMailClient {}
```

- [ ] **Step 7: Run the smoke test to verify it passes**

Run:

```bash
npm test -- tests/client.test.ts
```

Expected:

```text
PASS  tests/client.test.ts
```

- [ ] **Step 8: Commit the bootstrap**

Run:

```bash
git add package.json package-lock.json tsconfig.json tsup.config.ts vitest.config.ts .gitignore src/index.ts src/client.ts tests/client.test.ts
git commit -m "chore: bootstrap yyds mail sdk package"
```

Expected:

```text
[main (root-commit) ...] chore: bootstrap yyds mail sdk package
```

## Task 2: Implement Core Types, Auth, Errors, And Transport

**Files:**
- Create: `src/core/types.ts`
- Create: `src/core/auth.ts`
- Create: `src/core/errors.ts`
- Create: `src/core/transport.ts`
- Create: `tests/core/auth.test.ts`
- Create: `tests/core/transport.test.ts`

- [ ] **Step 1: Write failing tests for auth header generation**

Write `tests/core/auth.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildAuthHeaders } from "../../src/core/auth";

describe("buildAuthHeaders", () => {
  it("builds api key headers", () => {
    const headers = buildAuthHeaders({ type: "apiKey", apiKey: "AC-123" });
    expect(headers["X-API-Key"]).toBe("AC-123");
  });

  it("builds jwt bearer headers", () => {
    const headers = buildAuthHeaders({ type: "jwt", token: "jwt-token" });
    expect(headers.Authorization).toBe("Bearer jwt-token");
  });

  it("builds temp token bearer headers", () => {
    const headers = buildAuthHeaders({ type: "tempToken", token: "temp-token" });
    expect(headers.Authorization).toBe("Bearer temp-token");
  });
});
```

- [ ] **Step 2: Write failing tests for transport behavior**

Write `tests/core/transport.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../src/core/errors";
import { Transport } from "../../src/core/transport";

describe("Transport", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
  });

  it("sends query strings and parses success payloads", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const transport = new Transport({
      baseUrl: "https://maliapi.215.im/v1",
      fetch: fetchMock,
      auth: { type: "apiKey", apiKey: "AC-123" }
    });

    const result = await transport.request<{ items: unknown[] }>({
      method: "GET",
      path: "/messages",
      query: { address: "test@example.com" }
    });

    expect(result.items).toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/messages?address=test%40example.com",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({ "X-API-Key": "AC-123" })
      })
    );
  });

  it("normalizes documented error payloads", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, error: "Too many requests", errorCode: "RATE_LIMITED" }),
        {
          status: 429,
          headers: { "Content-Type": "application/json", "Retry-After": "30" }
        }
      )
    );

    const transport = new Transport({
      baseUrl: "https://maliapi.215.im/v1",
      fetch: fetchMock
    });

    await expect(
      transport.request({ method: "GET", path: "/stats" })
    ).rejects.toEqual(
      expect.objectContaining<ApiError>({
        status: 429,
        error: "Too many requests",
        errorCode: "RATE_LIMITED",
        retryAfter: 30
      })
    );
  });

  it("refreshes temp token once on unauthorized response", async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: false, error: "Unauthorized", errorCode: "UNAUTHORIZED" }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      );

    const refreshTempToken = vi.fn().mockResolvedValue("fresh-token");
    const transport = new Transport({
      baseUrl: "https://maliapi.215.im/v1",
      fetch: fetchMock,
      auth: { type: "tempToken", token: "stale-token", refreshTempToken }
    });

    const result = await transport.request<{ ok: boolean }>({
      method: "GET",
      path: "/accounts/me"
    });

    expect(result.ok).toBe(true);
    expect(refreshTempToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://maliapi.215.im/v1/accounts/me",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer fresh-token" })
      })
    );
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run:

```bash
npm test -- tests/core/auth.test.ts tests/core/transport.test.ts
```

Expected:

```text
FAIL  tests/core/auth.test.ts
FAIL  tests/core/transport.test.ts
Cannot find module '../../src/core/auth'
```

- [ ] **Step 4: Implement shared config and request types**

Write `src/core/types.ts`:

```ts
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
```

- [ ] **Step 5: Implement auth and error normalization**

Write `src/core/auth.ts`:

```ts
import type { AuthConfig } from "./types";

export function buildAuthHeaders(auth?: AuthConfig): Record<string, string> {
  if (!auth) return {};
  if (auth.type === "apiKey") {
    return { "X-API-Key": auth.apiKey };
  }

  return { Authorization: `Bearer ${auth.token}` };
}
```

Write `src/core/errors.ts`:

```ts
export class ApiError extends Error {
  status: number;
  error: string;
  errorCode?: string;
  retryAfter?: number;
  payload?: unknown;

  constructor(args: {
    status: number;
    error: string;
    errorCode?: string;
    retryAfter?: number;
    payload?: unknown;
  }) {
    super(args.error);
    this.name = "ApiError";
    this.status = args.status;
    this.error = args.error;
    this.errorCode = args.errorCode;
    this.retryAfter = args.retryAfter;
    this.payload = args.payload;
  }
}
```

- [ ] **Step 6: Implement the transport**

Write `src/core/transport.ts`:

```ts
import { buildAuthHeaders } from "./auth";
import { ApiError } from "./errors";
import type { ClientConfig, RequestOptions, TempTokenAuth } from "./types";

function buildUrl(baseUrl: string, path: string, query?: Record<string, unknown>): string {
  const url = new URL(path.replace(/^\//, ""), baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) continue;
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

  constructor(config: ClientConfig) {
    this.baseUrl = config.baseUrl ?? "https://maliapi.215.im/v1";
    this.fetchImpl = config.fetch ?? fetch;
    this.auth = config.auth;
    this.userAgent = config.userAgent;
  }

  async request<TResponse, TBody = unknown>(options: RequestOptions<TBody>): Promise<TResponse> {
    const url = buildUrl(this.baseUrl, options.path, options.query);
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...buildAuthHeaders(this.auth),
      ...options.headers
    };

    if (this.userAgent) {
      headers["User-Agent"] = this.userAgent;
    }

    const init: RequestInit = {
      method: options.method,
      headers,
      signal: options.signal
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
      return (text ? JSON.parse(text) : undefined) as TResponse;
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
        skipTempTokenRetry: true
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
      payload
    });
  }
}
```

- [ ] **Step 7: Run the tests to verify they pass**

Run:

```bash
npm test -- tests/core/auth.test.ts tests/core/transport.test.ts
```

Expected:

```text
PASS  tests/core/auth.test.ts
PASS  tests/core/transport.test.ts
```

- [ ] **Step 8: Commit the core layer**

Run:

```bash
git add src/core tests/core
git commit -m "feat: add core auth and transport layer"
```

Expected:

```text
[main ...] feat: add core auth and transport layer
```

## Task 3: Add Client Composition And Public Endpoints

**Files:**
- Modify: `src/client.ts`
- Create: `src/resources/public.ts`
- Create: `src/types/public.ts`
- Modify: `src/index.ts`
- Create: `tests/resources/public.test.ts`

- [ ] **Step 1: Write the failing tests for client composition and public endpoints**

Write `tests/resources/public.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { YydsMailClient } from "../../src";

describe("public endpoints", () => {
  it("calls GET /domains", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ name: "public.example.com" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.public.domains();

    expect(result).toEqual([{ name: "public.example.com" }]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/domains",
      expect.objectContaining({ method: "GET" })
    );
  });

  it("calls the remaining documented public endpoints", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: "plan_1" }]), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ monthly: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ enabled: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ inboxes: 12 }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      );

    const client = new YydsMailClient({ fetch: fetchMock });

    await client.public.plans();
    await client.public.pricing();
    await client.public.domainRewardConfig();
    await client.public.stats();

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "https://maliapi.215.im/v1/plans",
      expect.objectContaining({ method: "GET" })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://maliapi.215.im/v1/pricing",
      expect.objectContaining({ method: "GET" })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "https://maliapi.215.im/v1/domain-reward/config",
      expect.objectContaining({ method: "GET" })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      "https://maliapi.215.im/v1/stats",
      expect.objectContaining({ method: "GET" })
    );
  });

  it("calls GET /stats through rawRequest", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ inboxes: 12 }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.rawRequest<{ inboxes: number }>({
      method: "GET",
      path: "/stats"
    });

    expect(result.inboxes).toBe(12);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run:

```bash
npm test -- tests/resources/public.test.ts
```

Expected:

```text
FAIL  tests/resources/public.test.ts
TypeError: Cannot read properties of undefined (reading 'domains')
```

- [ ] **Step 3: Implement public endpoint types**

Write `src/types/public.ts`:

```ts
export interface PublicDomain {
  name?: string;
  [key: string]: unknown;
}

export interface PublicPlan {
  id?: string;
  name?: string;
  [key: string]: unknown;
}

export interface PublicPricing {
  [key: string]: unknown;
}

export interface DomainRewardConfig {
  [key: string]: unknown;
}

export interface PublicStats {
  [key: string]: unknown;
}
```

- [ ] **Step 4: Implement the public resource and full client wiring**

Write `src/resources/public.ts`:

```ts
import type { Transport } from "../core/transport";
import type {
  DomainRewardConfig,
  PublicDomain,
  PublicPlan,
  PublicPricing,
  PublicStats
} from "../types/public";

export class PublicResource {
  constructor(private readonly transport: Transport) {}

  domains(): Promise<PublicDomain[]> {
    return this.transport.request({ method: "GET", path: "/domains" });
  }

  plans(): Promise<PublicPlan[]> {
    return this.transport.request({ method: "GET", path: "/plans" });
  }

  pricing(): Promise<PublicPricing> {
    return this.transport.request({ method: "GET", path: "/pricing" });
  }

  domainRewardConfig(): Promise<DomainRewardConfig> {
    return this.transport.request({ method: "GET", path: "/domain-reward/config" });
  }

  stats(): Promise<PublicStats> {
    return this.transport.request({ method: "GET", path: "/stats" });
  }
}
```

Replace `src/client.ts` with:

```ts
import { Transport } from "./core/transport";
import type { ClientConfig, RequestOptions } from "./core/types";
import { PublicResource } from "./resources/public";

export class YydsMailClient {
  readonly public: PublicResource;
  protected readonly transport: Transport;

  constructor(config: ClientConfig = {}) {
    this.transport = new Transport(config);
    this.public = new PublicResource(this.transport);
  }

  rawRequest<TResponse, TBody = unknown>(options: RequestOptions<TBody>): Promise<TResponse> {
    return this.transport.request<TResponse, TBody>(options);
  }
}
```

Replace `src/index.ts` with:

```ts
export { YydsMailClient } from "./client";
export type {
  AuthConfig,
  ClientConfig,
  RequestOptions,
  ApiKeyAuth,
  JwtAuth,
  TempTokenAuth
} from "./core/types";
export { ApiError } from "./core/errors";
```

- [ ] **Step 5: Run the public endpoint tests**

Run:

```bash
npm test -- tests/resources/public.test.ts tests/client.test.ts
```

Expected:

```text
PASS  tests/resources/public.test.ts
PASS  tests/client.test.ts
```

- [ ] **Step 6: Commit the public resource**

Run:

```bash
git add src/client.ts src/index.ts src/resources/public.ts src/types/public.ts tests/resources/public.test.ts
git commit -m "feat: add public endpoint client methods"
```

Expected:

```text
[main ...] feat: add public endpoint client methods
```

## Task 4: Add Accounts Endpoints And Temp Inbox Rules

**Files:**
- Create: `src/types/accounts.ts`
- Create: `src/resources/accounts.ts`
- Modify: `src/client.ts`
- Create: `tests/resources/accounts.test.ts`

- [ ] **Step 1: Write the failing tests for accounts endpoints**

Write `tests/resources/accounts.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { YydsMailClient } from "../../src";

describe("accounts endpoints", () => {
  it("creates a temporary inbox with a domain", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "acc_1", address: "alias@public.example.com" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.accounts.createTemporary({
      address: "alias",
      domain: "public.example.com"
    });

    expect(result.id).toBe("acc_1");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/accounts",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ address: "alias", domain: "public.example.com" })
      })
    );
  });

  it("rejects invalid wildcard rule payloads before sending requests", async () => {
    const client = new YydsMailClient({ fetch: vi.fn() });

    await expect(
      client.accounts.createTemporary({
        address: "alias@example.com",
        domain: "public.example.com",
        wildcardRuleId: "wr_1"
      })
    ).rejects.toThrow("domain and wildcardRuleId cannot be used together");
  });

  it("refreshes temp token via POST /token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ token: "fresh-temp-token" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const client = new YydsMailClient({
      fetch: fetchMock,
      auth: { type: "tempToken", token: "stale-token" }
    });

    const result = await client.accounts.refreshTempToken();
    expect(result).toEqual({ token: "fresh-temp-token" });
  });

  it("gets current account, gets account by id, and deletes account", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "acc_me", address: "me@example.com" }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "acc_2", address: "two@example.com" }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const client = new YydsMailClient({ fetch: fetchMock });

    const me = await client.accounts.me();
    const account = await client.accounts.get("acc_2");
    const removed = await client.accounts.remove("acc_2");

    expect(me.id).toBe("acc_me");
    expect(account.id).toBe("acc_2");
    expect(removed).toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "https://maliapi.215.im/v1/accounts/me",
      expect.objectContaining({ method: "GET" })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://maliapi.215.im/v1/accounts/acc_2",
      expect.objectContaining({ method: "GET" })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "https://maliapi.215.im/v1/accounts/acc_2",
      expect.objectContaining({ method: "DELETE" })
    );
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run:

```bash
npm test -- tests/resources/accounts.test.ts
```

Expected:

```text
FAIL  tests/resources/accounts.test.ts
TypeError: Cannot read properties of undefined (reading 'createTemporary')
```

- [ ] **Step 3: Implement account types**

Write `src/types/accounts.ts`:

```ts
export interface CreateTemporaryAccountInput {
  address: string;
  domain?: string;
  wildcardRuleId?: string;
  subdomainLabel?: string;
}

export interface TemporaryAccount {
  id?: string;
  address?: string;
  [key: string]: unknown;
}

export interface RefreshTempTokenResponse {
  token?: string;
  [key: string]: unknown;
}
```

- [ ] **Step 4: Implement the accounts resource**

Write `src/resources/accounts.ts`:

```ts
import type { Transport } from "../core/transport";
import type {
  CreateTemporaryAccountInput,
  RefreshTempTokenResponse,
  TemporaryAccount
} from "../types/accounts";

function validateCreateTemporaryInput(input: CreateTemporaryAccountInput): void {
  if (input.domain && input.wildcardRuleId) {
    throw new Error("domain and wildcardRuleId cannot be used together");
  }

  if (input.subdomainLabel && !input.wildcardRuleId) {
    throw new Error("subdomainLabel can only be used with wildcardRuleId");
  }

  if (input.wildcardRuleId && input.address.includes("@")) {
    throw new Error("address must be local-part only when wildcardRuleId is used");
  }
}

export class AccountsResource {
  constructor(private readonly transport: Transport) {}

  createTemporary(input: CreateTemporaryAccountInput): Promise<TemporaryAccount> {
    validateCreateTemporaryInput(input);
    return this.transport.request({
      method: "POST",
      path: "/accounts",
      body: input
    });
  }

  refreshTempToken(): Promise<RefreshTempTokenResponse> {
    return this.transport.request({
      method: "POST",
      path: "/token"
    });
  }

  me(): Promise<TemporaryAccount> {
    return this.transport.request({
      method: "GET",
      path: "/accounts/me"
    });
  }

  get(id: string): Promise<TemporaryAccount> {
    return this.transport.request({
      method: "GET",
      path: `/accounts/${id}`
    });
  }

  remove(id: string): Promise<void> {
    return this.transport.request({
      method: "DELETE",
      path: `/accounts/${id}`
    });
  }
}
```

Modify `src/client.ts`:

```ts
import { Transport } from "./core/transport";
import type { ClientConfig, RequestOptions } from "./core/types";
import { AccountsResource } from "./resources/accounts";
import { PublicResource } from "./resources/public";

export class YydsMailClient {
  readonly public: PublicResource;
  readonly accounts: AccountsResource;
  protected readonly transport: Transport;

  constructor(config: ClientConfig = {}) {
    this.transport = new Transport(config);
    this.public = new PublicResource(this.transport);
    this.accounts = new AccountsResource(this.transport);
  }

  rawRequest<TResponse, TBody = unknown>(options: RequestOptions<TBody>): Promise<TResponse> {
    return this.transport.request<TResponse, TBody>(options);
  }
}
```

- [ ] **Step 5: Run the accounts tests**

Run:

```bash
npm test -- tests/resources/accounts.test.ts
```

Expected:

```text
PASS  tests/resources/accounts.test.ts
```

- [ ] **Step 6: Commit the accounts resource**

Run:

```bash
git add src/client.ts src/resources/accounts.ts src/types/accounts.ts tests/resources/accounts.test.ts
git commit -m "feat: add temporary account client methods"
```

Expected:

```text
[main ...] feat: add temporary account client methods
```

## Task 5: Add Messages Endpoints

**Files:**
- Create: `src/types/messages.ts`
- Create: `src/resources/messages.ts`
- Modify: `src/client.ts`
- Create: `tests/resources/messages.test.ts`

- [ ] **Step 1: Write the failing tests for messages**

Write `tests/resources/messages.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { YydsMailClient } from "../../src";

describe("messages endpoints", () => {
  it("lists messages for an address", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ id: "msg_1" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.messages.list({ address: "alias@example.com" });

    expect(result).toEqual([{ id: "msg_1" }]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/messages?address=alias%40example.com",
      expect.objectContaining({ method: "GET" })
    );
  });

  it("gets a single message", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "msg_1", seen: false }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.messages.get("msg_1", {
      address: "alias@example.com"
    });

    expect(result.id).toBe("msg_1");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/messages/msg_1?address=alias%40example.com",
      expect.objectContaining({ method: "GET" })
    );
  });

  it("updates a message through PATCH /messages/:id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "msg_1", seen: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    await client.messages.update("msg_1", {
      address: "alias@example.com",
      seen: true
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/messages/msg_1?address=alias%40example.com",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ seen: true })
      })
    );
  });

  it("fetches raw message source through /sources/:id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ source: "raw content" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.messages.source("src_1", {
      address: "alias@example.com"
    });

    expect(result).toEqual({ source: "raw content" });
  });

  it("marks the mailbox as read and deletes a message", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const client = new YydsMailClient({ fetch: fetchMock });

    const marked = await client.messages.markRead({ address: "alias@example.com" });
    const removed = await client.messages.delete("msg_1", {
      address: "alias@example.com"
    });

    expect(marked).toEqual({ success: true });
    expect(removed).toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "https://maliapi.215.im/v1/messages/mark-read",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ address: "alias@example.com" })
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://maliapi.215.im/v1/messages/msg_1?address=alias%40example.com",
      expect.objectContaining({ method: "DELETE" })
    );
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run:

```bash
npm test -- tests/resources/messages.test.ts
```

Expected:

```text
FAIL  tests/resources/messages.test.ts
TypeError: Cannot read properties of undefined (reading 'list')
```

- [ ] **Step 3: Implement message types**

Write `src/types/messages.ts`:

```ts
export interface MessageQuery {
  address: string;
}

export interface MailMessage {
  id?: string;
  seen?: boolean;
  [key: string]: unknown;
}

export interface UpdateMessageInput extends MessageQuery {
  seen?: boolean;
}

export interface MarkReadInput {
  [key: string]: unknown;
}

export interface MessageSource {
  source?: string;
  [key: string]: unknown;
}
```

- [ ] **Step 4: Implement the messages resource**

Write `src/resources/messages.ts`:

```ts
import type { Transport } from "../core/transport";
import type {
  MailMessage,
  MarkReadInput,
  MessageQuery,
  MessageSource,
  UpdateMessageInput
} from "../types/messages";

export class MessagesResource {
  constructor(private readonly transport: Transport) {}

  list(query: MessageQuery): Promise<MailMessage[]> {
    return this.transport.request({
      method: "GET",
      path: "/messages",
      query
    });
  }

  get(id: string, query: MessageQuery): Promise<MailMessage> {
    return this.transport.request({
      method: "GET",
      path: `/messages/${id}`,
      query
    });
  }

  update(id: string, input: UpdateMessageInput): Promise<MailMessage> {
    const { address, ...body } = input;
    return this.transport.request({
      method: "PATCH",
      path: `/messages/${id}`,
      query: { address },
      body
    });
  }

  delete(id: string, query: MessageQuery): Promise<void> {
    return this.transport.request({
      method: "DELETE",
      path: `/messages/${id}`,
      query
    });
  }

  markRead(input: MarkReadInput): Promise<Record<string, unknown>> {
    return this.transport.request({
      method: "POST",
      path: "/messages/mark-read",
      body: input
    });
  }

  source(id: string, query: MessageQuery): Promise<MessageSource> {
    return this.transport.request({
      method: "GET",
      path: `/sources/${id}`,
      query
    });
  }
}
```

Modify `src/client.ts`:

```ts
import { Transport } from "./core/transport";
import type { ClientConfig, RequestOptions } from "./core/types";
import { AccountsResource } from "./resources/accounts";
import { MessagesResource } from "./resources/messages";
import { PublicResource } from "./resources/public";

export class YydsMailClient {
  readonly public: PublicResource;
  readonly accounts: AccountsResource;
  readonly messages: MessagesResource;
  protected readonly transport: Transport;

  constructor(config: ClientConfig = {}) {
    this.transport = new Transport(config);
    this.public = new PublicResource(this.transport);
    this.accounts = new AccountsResource(this.transport);
    this.messages = new MessagesResource(this.transport);
  }

  rawRequest<TResponse, TBody = unknown>(options: RequestOptions<TBody>): Promise<TResponse> {
    return this.transport.request<TResponse, TBody>(options);
  }
}
```

- [ ] **Step 5: Run the messages tests**

Run:

```bash
npm test -- tests/resources/messages.test.ts
```

Expected:

```text
PASS  tests/resources/messages.test.ts
```

- [ ] **Step 6: Commit the messages resource**

Run:

```bash
git add src/client.ts src/resources/messages.ts src/types/messages.ts tests/resources/messages.test.ts
git commit -m "feat: add message client methods"
```

Expected:

```text
[main ...] feat: add message client methods
```

## Task 6: Add Webhooks Endpoints

**Files:**
- Create: `src/types/webhooks.ts`
- Create: `src/resources/webhooks.ts`
- Modify: `src/client.ts`
- Create: `tests/resources/webhooks.test.ts`

- [ ] **Step 1: Write the failing tests for webhooks**

Write `tests/resources/webhooks.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { YydsMailClient } from "../../src";

describe("webhooks endpoints", () => {
  it("lists webhooks", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ id: "wh_1" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.webhooks.list();

    expect(result).toEqual([{ id: "wh_1" }]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/me/webhooks",
      expect.objectContaining({ method: "GET" })
    );
  });

  it("creates a webhook", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "wh_1", url: "https://example.com/hook" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    await client.webhooks.create({ url: "https://example.com/hook" });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/me/webhooks",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ url: "https://example.com/hook" })
      })
    );
  });

  it("updates and deletes a webhook", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "wh_1", enabled: false }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const client = new YydsMailClient({ fetch: fetchMock });

    const updated = await client.webhooks.update("wh_1", { enabled: false });
    const removed = await client.webhooks.delete("wh_1");

    expect(updated).toEqual({ id: "wh_1", enabled: false });
    expect(removed).toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "https://maliapi.215.im/v1/me/webhooks/wh_1",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ enabled: false })
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://maliapi.215.im/v1/me/webhooks/wh_1",
      expect.objectContaining({ method: "DELETE" })
    );
  });

  it("tests and regenerates a webhook secret", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ secret: "whsec_123" }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      );

    const client = new YydsMailClient({ fetch: fetchMock });

    await client.webhooks.test("wh_1");
    const result = await client.webhooks.regenerateSecret("wh_1");

    expect(result).toEqual({ secret: "whsec_123" });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run:

```bash
npm test -- tests/resources/webhooks.test.ts
```

Expected:

```text
FAIL  tests/resources/webhooks.test.ts
TypeError: Cannot read properties of undefined (reading 'list')
```

- [ ] **Step 3: Implement webhook types**

Write `src/types/webhooks.ts`:

```ts
export interface Webhook {
  id?: string;
  url?: string;
  [key: string]: unknown;
}

export interface CreateWebhookInput {
  url: string;
  [key: string]: unknown;
}

export interface UpdateWebhookInput {
  [key: string]: unknown;
}

export interface RegenerateSecretResponse {
  secret?: string;
  [key: string]: unknown;
}
```

- [ ] **Step 4: Implement the webhooks resource**

Write `src/resources/webhooks.ts`:

```ts
import type { Transport } from "../core/transport";
import type {
  CreateWebhookInput,
  RegenerateSecretResponse,
  UpdateWebhookInput,
  Webhook
} from "../types/webhooks";

export class WebhooksResource {
  constructor(private readonly transport: Transport) {}

  list(): Promise<Webhook[]> {
    return this.transport.request({
      method: "GET",
      path: "/me/webhooks"
    });
  }

  create(input: CreateWebhookInput): Promise<Webhook> {
    return this.transport.request({
      method: "POST",
      path: "/me/webhooks",
      body: input
    });
  }

  update(id: string, input: UpdateWebhookInput): Promise<Webhook> {
    return this.transport.request({
      method: "PATCH",
      path: `/me/webhooks/${id}`,
      body: input
    });
  }

  delete(id: string): Promise<void> {
    return this.transport.request({
      method: "DELETE",
      path: `/me/webhooks/${id}`
    });
  }

  test(id: string): Promise<Record<string, unknown>> {
    return this.transport.request({
      method: "POST",
      path: `/me/webhooks/${id}/test`
    });
  }

  regenerateSecret(id: string): Promise<RegenerateSecretResponse> {
    return this.transport.request({
      method: "POST",
      path: `/me/webhooks/${id}/regenerate-secret`
    });
  }
}
```

Modify `src/client.ts`:

```ts
import { Transport } from "./core/transport";
import type { ClientConfig, RequestOptions } from "./core/types";
import { AccountsResource } from "./resources/accounts";
import { MessagesResource } from "./resources/messages";
import { PublicResource } from "./resources/public";
import { WebhooksResource } from "./resources/webhooks";

export class YydsMailClient {
  readonly public: PublicResource;
  readonly accounts: AccountsResource;
  readonly messages: MessagesResource;
  readonly webhooks: WebhooksResource;
  protected readonly transport: Transport;

  constructor(config: ClientConfig = {}) {
    this.transport = new Transport(config);
    this.public = new PublicResource(this.transport);
    this.accounts = new AccountsResource(this.transport);
    this.messages = new MessagesResource(this.transport);
    this.webhooks = new WebhooksResource(this.transport);
  }

  rawRequest<TResponse, TBody = unknown>(options: RequestOptions<TBody>): Promise<TResponse> {
    return this.transport.request<TResponse, TBody>(options);
  }
}
```

- [ ] **Step 5: Run the webhook tests**

Run:

```bash
npm test -- tests/resources/webhooks.test.ts
```

Expected:

```text
PASS  tests/resources/webhooks.test.ts
```

- [ ] **Step 6: Commit the webhooks resource**

Run:

```bash
git add src/client.ts src/resources/webhooks.ts src/types/webhooks.ts tests/resources/webhooks.test.ts
git commit -m "feat: add webhook client methods"
```

Expected:

```text
[main ...] feat: add webhook client methods
```

## Task 7: Finish Documentation, Examples, And Full Verification

**Files:**
- Create: `examples/basic-api-key.ts`
- Create: `examples/temp-inbox.ts`
- Create: `README.md`
- Modify: `src/index.ts`

- [ ] **Step 1: Add the example programs**

Write `examples/basic-api-key.ts`:

```ts
import { YydsMailClient } from "../src";

const client = new YydsMailClient({
  auth: { type: "apiKey", apiKey: process.env.YYDS_API_KEY ?? "" }
});

async function main() {
  const domains = await client.public.domains();
  const webhooks = await client.webhooks.list();

  console.log({ domains, webhooks });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

Write `examples/temp-inbox.ts`:

```ts
import { YydsMailClient } from "../src";

const client = new YydsMailClient({
  auth: {
    type: "tempToken",
    token: process.env.YYDS_TEMP_TOKEN ?? "",
    refreshTempToken: async () => {
      const refreshClient = new YydsMailClient({
        auth: { type: "tempToken", token: process.env.YYDS_TEMP_TOKEN ?? "" }
      });

      const refreshed = await refreshClient.accounts.refreshTempToken();
      return String(refreshed.token ?? "");
    }
  }
});

async function main() {
  const me = await client.accounts.me();
  const messages = await client.messages.list({
    address: String(me.address ?? "")
  });

  console.log({ me, messages });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

- [ ] **Step 2: Add README usage documentation**

Write `README.md`:

````md
# YYDS Mail Client

Reusable TypeScript SDK for the public YYDS Mail API.

## Install

```bash
npm install yyds-mail-client
```

## Authentication

Supported auth modes:

- API key via `X-API-Key`
- Bearer JWT
- Temp token with optional refresh callback

## Usage

### API key client

```ts
import { YydsMailClient } from "yyds-mail-client";

const client = new YydsMailClient({
  auth: { type: "apiKey", apiKey: process.env.YYDS_API_KEY! }
});

const domains = await client.public.domains();
const plans = await client.public.plans();
```

### Temp inbox client

```ts
import { YydsMailClient } from "yyds-mail-client";

const client = new YydsMailClient({
  auth: {
    type: "tempToken",
    token: process.env.YYDS_TEMP_TOKEN!,
    refreshTempToken: async () => {
      const result = await client.accounts.refreshTempToken();
      return String(result.token);
    }
  }
});

const me = await client.accounts.me();
const messages = await client.messages.list({ address: String(me.address) });
```

## Covered endpoints

- Public: `/domains`, `/plans`, `/pricing`, `/domain-reward/config`, `/stats`
- Accounts: `/accounts`, `/token`, `/accounts/me`, `/accounts/{id}`
- Messages: `/messages`, `/messages/mark-read`, `/messages/{id}`, `/sources/{id}`
- Webhooks: `/me/webhooks`, `/me/webhooks/{id}`, `/test`, `/regenerate-secret`

## Notes

- This package intentionally models only the public API surface documented in `https://maliapi.215.im/v1/llms.txt`.
- Undocumented admin and console-only routes are out of scope.
````

- [ ] **Step 3: Export resource and type modules from the package entry point**

Replace `src/index.ts` with:

```ts
export { YydsMailClient } from "./client";
export { ApiError } from "./core/errors";
export type {
  ApiKeyAuth,
  AuthConfig,
  ClientConfig,
  JwtAuth,
  RequestOptions,
  TempTokenAuth
} from "./core/types";
export type {
  CreateTemporaryAccountInput,
  RefreshTempTokenResponse,
  TemporaryAccount
} from "./types/accounts";
export type {
  MailMessage,
  MarkReadInput,
  MessageQuery,
  MessageSource,
  UpdateMessageInput
} from "./types/messages";
export type {
  DomainRewardConfig,
  PublicDomain,
  PublicPlan,
  PublicPricing,
  PublicStats
} from "./types/public";
export type {
  CreateWebhookInput,
  RegenerateSecretResponse,
  UpdateWebhookInput,
  Webhook
} from "./types/webhooks";
```

- [ ] **Step 4: Run the full verification suite**

Run:

```bash
npm run typecheck
npm test
npm run build
```

Expected:

```text
Found 0 errors
All tests passed
CLI Building entry: src/index.ts
```

- [ ] **Step 5: Commit the final package polish**

Run:

```bash
git add README.md examples src/index.ts
git commit -m "docs: add examples and package exports"
```

Expected:

```text
[main ...] docs: add examples and package exports
```

## Spec Coverage Check

This plan covers each approved spec area:

- Auth: Task 2 implements API key, JWT, and temp token headers plus one-time temp token retry.
- Public endpoints: Task 3 implements `domains`, `plans`, `pricing`, `domain-reward/config`, and `stats`.
- Temporary email endpoints: Task 4 implements `POST /accounts`, `POST /token`, `GET /accounts/me`, `GET /accounts/{id}`, and `DELETE /accounts/{id}` plus documented request validation rules.
- Messages endpoints: Task 5 implements list, detail, patch update, delete, mark-read, and raw source lookup.
- Webhooks endpoints: Task 6 implements list, create, update, delete, test, and regenerate-secret.
- Error handling: Task 2 implements the documented error envelope and `Retry-After`.
- Raw request escape hatch: Task 3 implements `rawRequest()`.
- Conservative packaging and examples: Task 7 finishes exports, docs, examples, and full verification.

## Self-Review Notes

- No unresolved placeholder markers remain.
- Method names are consistent across plan tasks: `createTemporary`, `refreshTempToken`, `markRead`, `regenerateSecret`.
- The plan stays inside the public `llms.txt` contract and does not add admin or console-only endpoints.
