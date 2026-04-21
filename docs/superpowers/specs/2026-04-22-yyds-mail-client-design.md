# YYDS Mail TypeScript SDK Design

Date: 2026-04-22
Status: Draft approved in chat, written for review
Source contract: https://maliapi.215.im/v1/llms.txt

## Goal

Build a reusable TypeScript SDK for the public YYDS Mail API surface documented in `llms.txt`. The SDK should provide typed, resource-oriented methods for the documented endpoints while staying close to the public contract and avoiding assumptions about undocumented behavior.

This SDK is intended to be reused across scripts and server-side applications, not as a one-off integration.

## Scope

The SDK will cover every public API area explicitly listed in `llms.txt`.

### Authentication

The SDK must support all documented auth modes from day 1:

- API key via `X-API-Key: AC-xxxxxx`
- Bearer JWT via `Authorization: Bearer <jwt>`
- Temp token via `Authorization: Bearer <temp-token>`

The SDK must keep temp-token lifecycle handling separate from standard signed-in auth flows.

### Public endpoints

The SDK will expose typed methods for:

- `GET /v1/domains`
- `GET /v1/plans`
- `GET /v1/pricing`
- `GET /v1/domain-reward/config`
- `GET /v1/stats`

### Temporary Email endpoints

The SDK will expose typed methods for:

- `POST /v1/accounts`
- `POST /v1/token`
- `GET /v1/accounts/me`
- `GET /v1/accounts/{id}`
- `DELETE /v1/accounts/{id}`

The create-account flow must model the documented request rules:

- `domain` and `wildcardRuleId` are mutually exclusive
- `subdomainLabel` is only valid with `wildcardRuleId`
- when `wildcardRuleId` is used, `address` must contain only the local part

### Messages endpoints

The SDK will expose typed methods for:

- `GET /v1/messages?address=xxx`
- `POST /v1/messages/mark-read`
- `GET /v1/messages/{id}?address=xxx`
- `PATCH /v1/messages/{id}?address=xxx`
- `DELETE /v1/messages/{id}?address=xxx`
- `GET /v1/sources/{id}?address=xxx`

### Webhooks endpoints

The SDK will expose typed methods for:

- `GET /v1/me/webhooks`
- `POST /v1/me/webhooks`
- `PATCH /v1/me/webhooks/{id}`
- `DELETE /v1/me/webhooks/{id}`
- `POST /v1/me/webhooks/{id}/test`
- `POST /v1/me/webhooks/{id}/regenerate-secret`

### Error handling

The SDK will parse the documented shared error envelope:

```json
{ "success": false, "error": "...", "errorCode": "..." }
```

The SDK must expose a typed error object carrying:

- HTTP status
- `error`
- `errorCode`
- `retryAfter` when a `429` includes `Retry-After`
- raw parsed payload for debugging

## Explicit exclusions

The SDK will not model any surfaces that `llms.txt` intentionally excludes:

- admin routes
- balance routes
- domain-governance routes
- other signed-in console-only routes not present in the public API contract

The SDK will also not include these v1 conveniences:

- inbox polling daemons
- inbox watcher abstractions
- webhook signature verification helpers without a documented signing contract
- undocumented automatic pagination helpers

## Product direction

The SDK should be opinionated but thin:

- expose typed resource methods for documented endpoints
- keep transport and auth centralized
- include a raw request escape hatch for unsupported future endpoints
- avoid inventing higher-level product abstractions that are not in the public contract

This balances ergonomics with contract fidelity.

## Runtime and packaging

The SDK will target:

- TypeScript source
- Node.js 18+ runtime
- native `fetch`

The package should ship:

- ESM build
- CommonJS build
- `.d.ts` type declarations

Recommended tooling:

- `tsup` for builds
- `typescript` for type-checking
- a lightweight test runner suitable for HTTP client unit tests

## Public API shape

The package should expose one main client and typed resource groups.

Example shape:

```ts
const client = new YydsMailClient({
  auth: { type: "apiKey", apiKey: process.env.YYDS_API_KEY! }
});

await client.public.domains();
await client.webhooks.list();
```

Temp-token session usage should also be first-class:

```ts
const inbox = new YydsMailClient({
  auth: {
    type: "tempToken",
    token: initialTempToken,
    refreshTempToken: async () => {
      // call /v1/token or otherwise supply a renewed temp token
      return nextTempToken;
    }
  }
});

await inbox.messages.list({ address: "alias@example.com" });
```

### Proposed resource surface

- `client.public`
- `client.accounts`
- `client.messages`
- `client.webhooks`
- `client.rawRequest()`

Resource methods should follow resource-oriented naming, for example:

- `client.public.domains()`
- `client.accounts.createTemporary()`
- `client.accounts.me()`
- `client.accounts.get(id)`
- `client.accounts.remove(id)`
- `client.accounts.refreshTempToken()`
- `client.messages.list({ address })`
- `client.messages.get(id, { address })`
- `client.messages.update(id, { address, ...patch })`
- `client.messages.delete(id, { address })`
- `client.messages.markRead(payload)`
- `client.messages.source(id, { address })`
- `client.webhooks.list()`
- `client.webhooks.create(payload)`
- `client.webhooks.update(id, payload)`
- `client.webhooks.delete(id)`
- `client.webhooks.test(id)`
- `client.webhooks.regenerateSecret(id)`

## Internal architecture

The package should be split into focused modules rather than one large file.

### File layout

```text
src/
  index.ts
  client.ts
  core/
    auth.ts
    errors.ts
    transport.ts
    types.ts
  resources/
    public.ts
    accounts.ts
    messages.ts
    webhooks.ts
  types/
    accounts.ts
    messages.ts
    public.ts
    webhooks.ts
```

### Responsibilities

- `client.ts`
  Owns top-level configuration, client construction, and resource wiring.

- `core/auth.ts`
  Defines auth config types and converts auth mode into request headers.

- `core/transport.ts`
  Builds URLs, serializes query params, sends requests, parses JSON, and maps failures into SDK errors.

- `core/errors.ts`
  Defines the SDK error class and error normalization logic.

- `core/types.ts`
  Holds shared config, request option, and utility types.

- `resources/*.ts`
  Implement endpoint-specific methods and keep endpoint path logic localized.

- `types/*.ts`
  Hold conservative interfaces for request and response payloads based on the public contract.

## Request flow

All SDK operations will use one request pipeline:

1. A resource method builds the endpoint path, query, and body.
2. The transport attaches headers for the configured auth mode.
3. The transport sends the request to `https://maliapi.215.im/v1`.
4. Success responses return typed payloads.
5. Failure responses are normalized into the shared SDK error.

## Auth flow

### API key

For `apiKey` auth, the SDK adds:

```http
X-API-Key: AC-xxxxxx
```

### JWT

For `jwt` auth, the SDK adds:

```http
Authorization: Bearer <jwt>
```

### Temp token

For `tempToken` auth, the SDK adds:

```http
Authorization: Bearer <temp-token>
```

The temp-token client may optionally accept a `refreshTempToken` callback. If a temp-token-authenticated request fails due to token expiry or invalidation, the SDK may:

1. invoke `refreshTempToken`
2. update the in-memory temp token
3. retry the failed request once

The SDK must not apply this retry path to API-key or JWT auth.

This keeps temp session logic isolated to inbox flows.

## Data modeling rules

Because the public documentation is compact, the SDK should stay conservative:

- model documented request inputs precisely
- avoid asserting undocumented response fields unless verified in implementation tests
- prefer optional properties when field presence is unclear from the public contract
- keep raw response access available where useful

## Testing strategy

The initial package should include unit tests for:

- auth header injection for all three auth modes
- query-string serialization
- base URL joining and path construction
- error envelope parsing
- `Retry-After` extraction for `429`
- one-time temp-token refresh retry behavior
- endpoint method to HTTP method/path/body mapping for all documented routes

The test suite should validate that the SDK follows `llms.txt`, not a guessed private API.

If live integration tests are added later, they should be opt-in and driven by user-supplied credentials.

## Examples and documentation

The package should ship example usage covering:

- constructing an API-key client
- constructing a JWT client
- constructing a temp-token client
- creating a temp inbox
- listing and reading messages
- marking messages read
- deleting messages
- reading raw message source
- managing webhooks
- calling public query endpoints

## Versioning

The package should start in `0.x` until the public API contract is validated more broadly against real responses.

This allows the SDK to tighten response types and method names without promising a fully stabilized contract too early.

## Success criteria

The SDK is successful when:

- it covers every public endpoint and auth mode listed in `llms.txt`
- consumers can use it as a reusable library rather than a one-off script
- temp inbox flows and signed-in API flows are both supported cleanly
- errors are typed and predictable
- undocumented API behavior is not invented into the SDK design

## Risks and mitigations

### Risk: response shapes are under-documented

Mitigation:

- keep response types conservative
- add raw response escape hatches
- verify against live responses during implementation when possible

### Risk: temp token refresh failure semantics are not fully documented

Mitigation:

- make refresh optional
- retry at most once
- surface the original error clearly if refresh fails

### Risk: future API expansion outpaces the typed surface

Mitigation:

- expose `rawRequest()`
- keep resource modules isolated so new endpoints can be added without breaking existing ones

## Implementation boundary

This design document only defines the SDK structure and behavior. It does not yet define the detailed implementation task breakdown. That plan should be created separately after this spec is reviewed and approved.
