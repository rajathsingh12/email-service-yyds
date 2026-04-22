# Changelog

## 0.1.0 - 2026-04-22

### Features
- Publish a reusable TypeScript SDK for the public YYDS Mail API.
- Add live-tested support for API key, JWT, and temp-token auth.
- Add a native `yyds` TypeScript CLI on top of the SDK.

### CLI
- Add commands for public endpoints, temp inbox management, messages, and webhooks.
- Add `--json` and `--raw` output modes.
- Add shell completion generation for `bash`, `zsh`, and `fish`.

### Testing
- Add unit tests, live integration tests, and CLI tests.
- Verify live API key, JWT, temp-token, and webhook flows.

### Release
- Add publish verification scripts and package metadata for npm distribution.
