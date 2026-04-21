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
      new Response(JSON.stringify({ success: true, data: { items: [] } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const transport = new Transport({
      baseUrl: "https://maliapi.215.im/v1",
      fetch: fetchMock,
      auth: { type: "apiKey", apiKey: "AC-123" },
    });

    const result = await transport.request<{ items: unknown[] }>({
      method: "GET",
      path: "/messages",
      query: { address: "test@example.com" },
    });

    expect(result.items).toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/messages?address=test%40example.com",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({ "X-API-Key": "AC-123" }),
      }),
    );
  });

  it("normalizes documented error payloads", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          error: "Too many requests",
          errorCode: "RATE_LIMITED",
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": "30",
          },
        },
      ),
    );

    const transport = new Transport({
      baseUrl: "https://maliapi.215.im/v1",
      fetch: fetchMock,
    });

    await expect(
      transport.request({ method: "GET", path: "/stats" }),
    ).rejects.toEqual(
      expect.objectContaining({
        name: "ApiError",
        message: "Too many requests",
        status: 429,
        error: "Too many requests",
        errorCode: "RATE_LIMITED",
        retryAfter: 30,
      }),
    );
  });

  it("refreshes temp token once on unauthorized response", async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: "Unauthorized",
            errorCode: "UNAUTHORIZED",
          }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { ok: true } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    const refreshTempToken = vi.fn().mockResolvedValue("fresh-token");
    const transport = new Transport({
      baseUrl: "https://maliapi.215.im/v1",
      fetch: fetchMock,
      auth: { type: "tempToken", token: "stale-token", refreshTempToken },
    });

    const result = await transport.request<{ ok: boolean }>({
      method: "GET",
      path: "/accounts/me",
    });

    expect(result.ok).toBe(true);
    expect(refreshTempToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://maliapi.215.im/v1/accounts/me",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer fresh-token" }),
      }),
    );
  });
});
