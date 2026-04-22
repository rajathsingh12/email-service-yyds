# YYDS Mail Client Start-Up Steps

## Overview

This project gives you two ways to use YYDS Mail:

- as a TypeScript SDK inside your own code
- as a CLI through the `yyds` command

The package already supports:

- API key auth
- JWT auth
- temp-token auth
- live-tested public, inbox, message, and webhook flows

## Prerequisites

- Node.js 18 or newer
- npm
- YYDS Mail credentials in `.env.local`

Minimum auth you need:

- `YYDS_API_KEY=...`

Optional, depending on what you want to test:

- `YYDS_JWT=...`
- `YYDS_TEMP_TOKEN=...`
- `YYDS_TEMP_ADDRESS=...`
- `YYDS_WEBHOOK_URL=...`
- `YYDS_TEST_DOMAIN=...`

## Initial Setup

1. Install dependencies.

```bash
npm install
```

2. Create the local env file.

```bash
cp .env.example .env.local
```

3. Add your credentials to `.env.local`.

Example:

```env
YYDS_API_KEY=AC-...
YYDS_JWT=...
YYDS_TEMP_TOKEN=...
YYDS_TEMP_ADDRESS=your-temp-inbox@example.com
YYDS_WEBHOOK_URL=https://httpbin.org/post
YYDS_TEST_DOMAIN=007.hzeg.eu.org
```

## Main Commands

### Development checks

```bash
npm run typecheck
npm test
npm run build
```

### Full release-quality verification

```bash
npm run release:check
```

### Live API validation

```bash
npm run smoke:live
npm run test:live
```

### CLI help

```bash
npm run cli:help
```

## CLI Usage

After building locally:

```bash
node dist/cli.js --help
```

If installed globally or linked locally:

```bash
yyds --help
```

## Auth Flags

The CLI accepts auth from either flags or `.env.local`.

Available auth flags:

- `--api-key <apiKey>`
- `--jwt <jwt>`
- `--temp-token <token>`
- `--base-url <url>`

Examples:

```bash
yyds domains list --api-key "$YYDS_API_KEY"
yyds webhooks list --jwt "$YYDS_JWT"
yyds accounts me --temp-token "$YYDS_TEMP_TOKEN"
```

## Output Modes

The CLI supports three output styles.

- default: pretty JSON
- `--json`: compact JSON
- `--raw`: raw strings when available, compact JSON otherwise

Examples:

```bash
yyds --json domains list
yyds --raw completion bash
```

## Shell Completion

### Bash

```bash
yyds --raw completion bash > ~/.yyds-completion.bash
source ~/.yyds-completion.bash
```

### Zsh

```bash
yyds --raw completion zsh > ~/.yyds-completion.zsh
source ~/.yyds-completion.zsh
```

### Fish

```bash
yyds --raw completion fish > ~/.config/fish/completions/yyds.fish
```

## Complete Command List

### Public commands

- `yyds domains list`
  Lists all public domains available from the API.

- `yyds plans list`
  Lists all pricing and plan tiers.

- `yyds pricing show`
  Shows pricing information.

- `yyds stats show`
  Shows public platform statistics.

### Accounts commands

- `yyds accounts create --address <address> --domain <domain>`
  Creates a temporary inbox. You can also pass `--local-part` and `--subdomain`.

- `yyds accounts me`
  Returns the current temp inbox profile for a temp token.

- `yyds accounts get <id>`
  Fetches a temp inbox by inbox id.

- `yyds accounts delete <id>`
  Deletes a temp inbox by inbox id.

- `yyds accounts refresh-token --address <address>`
  Refreshes the temp token for the given final inbox address.

### Messages commands

- `yyds messages list --address <address>`
  Lists messages for the given inbox address.

- `yyds messages get <id> --address <address>`
  Fetches a specific message by id.

- `yyds messages mark-read --address <address>`
  Marks all messages in the mailbox as read.

- `yyds messages delete <id> --address <address>`
  Deletes a specific message by id.

### Webhooks commands

- `yyds webhooks list`
  Lists webhook subscriptions for the authenticated account.

- `yyds webhooks create --url <url>`
  Creates a webhook subscription.

- `yyds webhooks update <id> [--url <url>] [--is-active true|false] [--event <event>]`
  Updates an existing webhook. Repeat `--event` to pass multiple event values.

- `yyds webhooks delete <id>`
  Deletes a webhook by id.

### Completion command

- `yyds completion bash`
  Generates Bash completion text.

- `yyds completion zsh`
  Generates Zsh completion text.

- `yyds completion fish`
  Generates Fish completion text.

## SDK Usage

Basic SDK example:

```ts
import { YydsMailClient } from "yyds-mail-client";

const client = new YydsMailClient({
  auth: { type: "apiKey", apiKey: process.env.YYDS_API_KEY! },
});

const domains = await client.public.domains();
const plans = await client.public.plans();
```

Temp-token example:

```ts
import { YydsMailClient } from "yyds-mail-client";

const client = new YydsMailClient({
  auth: {
    type: "tempToken",
    token: process.env.YYDS_TEMP_TOKEN!,
    refreshTempToken: async () => {
      const refreshed = await client.accounts.refreshTempToken(
        process.env.YYDS_TEMP_ADDRESS!,
      );
      return String(refreshed.token);
    },
  },
});

const me = await client.accounts.me();
const messages = await client.messages.list({ address: String(me.address) });
```

## Release Steps

Current release target:

- `0.1.0`

Recommended local release flow:

```bash
npm run release:check
npm run test:live
npm publish --access public
```

## Current Blocker

The repository is release-ready locally, but `npm publish` cannot run until npm auth is configured on this machine.

To fix that, run:

```bash
npm login
```

Then verify:

```bash
npm whoami
```

After that, publishing can proceed.
