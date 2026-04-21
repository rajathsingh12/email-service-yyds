import { describe, expect, it, vi } from "vitest";
import { YydsMailClient } from "../../src";

describe("accounts endpoints", () => {
  it("creates a temporary inbox with a domain", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: { id: "acc_1", address: "alias@public.example.com" },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.accounts.createTemporary({
      address: "alias",
      domain: "public.example.com",
    });

    expect(result.id).toBe("acc_1");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/accounts",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          address: "alias",
          domain: "public.example.com",
          localPart: "alias",
          subdomain: undefined,
        }),
      }),
    );
  });

  it("rejects invalid wildcard rule payloads before sending requests", async () => {
    const client = new YydsMailClient({ fetch: vi.fn() });

    await expect(
      client.accounts.createTemporary({
        address: "alias@example.com",
        domain: "public.example.com",
        wildcardRuleId: "wr_1",
      }),
    ).rejects.toThrow("domain and wildcardRuleId cannot be used together");
  });

  it("refreshes temp token via POST /token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { token: "fresh-temp-token" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = new YydsMailClient({
      fetch: fetchMock,
      auth: { type: "tempToken", token: "stale-token" },
    });

    const result = await client.accounts.refreshTempToken("alias@example.com");
    expect(result).toEqual({ token: "fresh-temp-token" });
  });

  it("gets current account, gets account by id, and deletes account", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { id: "acc_me", address: "me@example.com" } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { id: "acc_2", address: "two@example.com" } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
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
      expect.objectContaining({ method: "GET" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://maliapi.215.im/v1/accounts/acc_2",
      expect.objectContaining({ method: "GET" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "https://maliapi.215.im/v1/accounts/acc_2",
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
