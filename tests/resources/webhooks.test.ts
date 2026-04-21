import { describe, expect, it, vi } from "vitest";
import { YydsMailClient } from "../../src";

describe("webhooks endpoints", () => {
  it("lists webhooks", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { webhooks: [{ id: "wh_1" }], total: 1 } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.webhooks.list();

    expect(result).toEqual([{ id: "wh_1" }]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/me/webhooks",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("creates a webhook", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { id: "wh_1", url: "https://example.com/hook" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    await client.webhooks.create({ url: "https://example.com/hook" });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/me/webhooks",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ url: "https://example.com/hook" }),
      }),
    );
  });

  it("updates and deletes a webhook", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { id: "wh_1", enabled: false } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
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
        body: JSON.stringify({ enabled: false }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://maliapi.215.im/v1/me/webhooks/wh_1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("tests and regenerates a webhook secret", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { ok: true } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { secret: "whsec_123" } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    const client = new YydsMailClient({ fetch: fetchMock });

    await client.webhooks.test("wh_1");
    const result = await client.webhooks.regenerateSecret("wh_1");

    expect(result).toEqual({ secret: "whsec_123" });
  });
});
