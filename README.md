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
  auth: { type: "apiKey", apiKey: process.env.YYDS_API_KEY! },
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
    },
  },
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
