import { beforeEach, describe, expect, it, vi } from "vitest";

import { createCliProgram, runCli } from "../src/cli-program";

describe("CLI", () => {
  const createClient = vi.fn();
  const print = vi.fn();
  const error = vi.fn();

  beforeEach(() => {
    createClient.mockReset();
    print.mockReset();
    error.mockReset();
  });

  it("lists domains through the SDK", async () => {
    createClient.mockReturnValue({
      public: {
        domains: vi.fn().mockResolvedValue([{ domain: "example.com" }]),
      },
    });

    const exitCode = await runCli(
      ["node", "yyds", "--api-key", "AC-123", "domains", "list"],
      { createClient, io: { print, error } },
    );

    expect(exitCode).toBe(0);
    expect(createClient).toHaveBeenCalledWith(
      { apiKey: "AC-123" },
      false,
    );
    expect(print).toHaveBeenCalledWith(
      JSON.stringify([{ domain: "example.com" }], null, 2),
    );
  });

  it("creates a temporary inbox from CLI flags", async () => {
    const createTemporary = vi
      .fn()
      .mockResolvedValue({ id: "acc_1", address: "alias@example.com" });

    createClient.mockReturnValue({
      accounts: {
        createTemporary,
      },
    });

    const exitCode = await runCli(
      [
        "node",
        "yyds",
        "--api-key",
        "AC-123",
        "accounts",
        "create",
        "--address",
        "alias",
        "--domain",
        "example.com",
      ],
      { createClient, io: { print, error } },
    );

    expect(exitCode).toBe(0);
    expect(createTemporary).toHaveBeenCalledWith({
      address: "alias",
      domain: "example.com",
      localPart: undefined,
      subdomain: undefined,
    });
  });

  it("deletes a message through the SDK", async () => {
    const removeMessage = vi.fn().mockResolvedValue(undefined);

    createClient.mockReturnValue({
      messages: {
        delete: removeMessage,
      },
    });

    const exitCode = await runCli(
      [
        "node",
        "yyds",
        "--api-key",
        "AC-123",
        "messages",
        "delete",
        "msg_1",
        "--address",
        "alias@example.com",
      ],
      { createClient, io: { print, error } },
    );

    expect(exitCode).toBe(0);
    expect(removeMessage).toHaveBeenCalledWith("msg_1", {
      address: "alias@example.com",
    });
  });

  it("updates a webhook through the SDK", async () => {
    const updateWebhook = vi.fn().mockResolvedValue({ id: "wh_1", isActive: false });

    createClient.mockReturnValue({
      webhooks: {
        update: updateWebhook,
      },
    });

    const exitCode = await runCli(
      [
        "node",
        "yyds",
        "--jwt",
        "jwt-token",
        "webhooks",
        "update",
        "wh_1",
        "--url",
        "https://httpbin.org/post",
        "--is-active",
        "false",
        "--event",
        "message.received",
      ],
      { createClient, io: { print, error } },
    );

    expect(exitCode).toBe(0);
    expect(updateWebhook).toHaveBeenCalledWith("wh_1", {
      url: "https://httpbin.org/post",
      isActive: false,
      events: ["message.received"],
    });
  });

  it("requires auth for authenticated commands", async () => {
    const previous = {
      apiKey: process.env.YYDS_API_KEY,
      jwt: process.env.YYDS_JWT,
      tempToken: process.env.YYDS_TEMP_TOKEN,
    };

    delete process.env.YYDS_API_KEY;
    delete process.env.YYDS_JWT;
    delete process.env.YYDS_TEMP_TOKEN;

    const exitCode = await runCli(
      ["node", "yyds", "webhooks", "list"],
      { io: { print, error } },
    );

    process.env.YYDS_API_KEY = previous.apiKey;
    process.env.YYDS_JWT = previous.jwt;
    process.env.YYDS_TEMP_TOKEN = previous.tempToken;

    expect(exitCode).toBe(1);
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining("Missing authentication"),
    );
  });

  it("renders help text with command groups", () => {
    const program = createCliProgram({
      createClient,
      io: { print, error },
    });

    const help = program.helpInformation();
    expect(help).toContain("domains");
    expect(help).toContain("accounts");
    expect(help).toContain("messages");
    expect(help).toContain("webhooks");
  });

  it("prints compact json with --json", async () => {
    createClient.mockReturnValue({
      public: {
        plans: vi.fn().mockResolvedValue([{ id: "free" }]),
      },
    });

    const exitCode = await runCli(
      ["node", "yyds", "--json", "plans", "list"],
      { createClient, io: { print, error } },
    );

    expect(exitCode).toBe(0);
    expect(print).toHaveBeenCalledWith('[{"id":"free"}]');
  });

  it("prints raw string output for completion", async () => {
    const exitCode = await runCli(
      ["node", "yyds", "--raw", "completion", "bash"],
      { createClient, io: { print, error } },
    );

    expect(exitCode).toBe(0);
    expect(print).toHaveBeenCalledWith(
      expect.stringMatching(/^# bash completion for yyds/),
    );
  });
});
