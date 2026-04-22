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
    expect(print).toHaveBeenCalledWith([{ domain: "example.com" }]);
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
});
