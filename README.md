# YYDS Mail Client

Reusable TypeScript SDK for the public YYDS Mail API.

## Install

```bash
npm install yyds-mail-client
```

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy the example env file and add your real credentials:

```bash
cp .env.example .env.local
```

3. Set at least one authenticated credential in `.env.local`:

- `YYDS_API_KEY=AC-...` or
- `YYDS_JWT=...`

Optional values for broader live coverage:

- `YYDS_WEBHOOK_URL=https://your-webhook-endpoint`
- `YYDS_TEMP_TOKEN=...`
- `YYDS_TEMP_ADDRESS=your-temp-inbox@example.com`
- `YYDS_TEST_DOMAIN=public.example.com`

The file `.env.local` is gitignored and intended for local credential storage.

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

### CLI

After building locally, run the CLI with:

```bash
node dist/cli.js --help
```

If you install the package globally or via `npm link`, the executable name is:

```bash
yyds --help
```

Example commands:

```bash
yyds domains list
yyds plans list
yyds pricing show
yyds stats show
yyds accounts create --address demo --domain 007.hzeg.eu.org
yyds messages list --address demo@example.com
yyds messages delete msg_1 --address demo@example.com
yyds webhooks list
yyds webhooks create --url https://httpbin.org/post --jwt "$YYDS_JWT"
yyds webhooks update wh_1 --url https://httpbin.org/post --is-active true
```

Auth can come from either flags or `.env.local`:

```bash
yyds domains list --api-key "$YYDS_API_KEY"
yyds webhooks list --jwt "$YYDS_JWT"
yyds accounts me --temp-token "$YYDS_TEMP_TOKEN"
```

Output modes:

```bash
yyds --json domains list
yyds --raw completion bash
```

- default: pretty JSON
- `--json`: compact JSON
- `--raw`: raw strings when available, compact JSON otherwise

Shell completion:

```bash
yyds --raw completion bash > ~/.yyds-completion.bash
source ~/.yyds-completion.bash

yyds --raw completion zsh > ~/.yyds-completion.zsh
source ~/.yyds-completion.zsh

yyds --raw completion fish > ~/.config/fish/completions/yyds.fish
```

### Launch the local examples and live checks

Run the authenticated example:

```bash
npm run example:basic
```

Run the temp-token example:

```bash
npm run example:temp
```

Run the broader live smoke script:

```bash
npm run smoke:live
```

Run the dedicated live integration tests:

```bash
npm run test:live
```

Run the normal unit test and build flow:

```bash
npm run typecheck
npm test
npm run build
npm run release:check
```

Show CLI help during development:

```bash
npm run cli:help
```

### Temp inbox client

```ts
import { YydsMailClient } from "yyds-mail-client";

const client = new YydsMailClient({
  auth: {
    type: "tempToken",
    token: process.env.YYDS_TEMP_TOKEN!,
    refreshTempToken: async () => {
      const result = await client.accounts.refreshTempToken(
        process.env.YYDS_TEMP_ADDRESS!,
      );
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

- This package intentionally models the public API surface documented in `https://vip.215.im/docs` and `https://maliapi.215.im/v1/llms.txt`.
- Undocumented admin and console-only routes are out of scope.
- For publish verification, run `npm run pack:check` before `npm publish`.

## Release

Release target:

- `0.1.0`

Suggested release flow:

```bash
npm run release:check
npm run test:live
npm publish --access public
```
# yyds-mail-cli
