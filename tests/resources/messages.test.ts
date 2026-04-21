import { describe, expect, it, vi } from "vitest";
import { YydsMailClient } from "../../src";

describe("messages endpoints", () => {
  it("lists messages for an address", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: { messages: [{ id: "msg_1" }], total: 1, unreadCount: 1 },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.messages.list({ address: "alias@example.com" });

    expect(result).toEqual([{ id: "msg_1" }]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/messages?address=alias%40example.com",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("gets a single message", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { id: "msg_1", seen: false } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.messages.get("msg_1", {
      address: "alias@example.com",
    });

    expect(result.id).toBe("msg_1");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/messages/msg_1?address=alias%40example.com",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("updates a message through PATCH /messages/:id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { id: "msg_1", seen: true } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    await client.messages.update("msg_1", {
      address: "alias@example.com",
      seen: true,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/messages/msg_1?address=alias%40example.com",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ seen: true }),
      }),
    );
  });

  it("fetches raw message source through /sources/:id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { id: "src_1", data: "raw content" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.messages.source("src_1", {
      address: "alias@example.com",
    });

    expect(result).toEqual({ id: "src_1", source: "raw content" });
  });

  it("marks the mailbox as read and deletes a message", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { mailbox: "alias@example.com", updated: 1 } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const client = new YydsMailClient({ fetch: fetchMock });

    const marked = await client.messages.markRead({ address: "alias@example.com" });
    const removed = await client.messages.delete("msg_1", {
      address: "alias@example.com",
    });

    expect(marked).toEqual({ mailbox: "alias@example.com", updated: 1 });
    expect(removed).toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "https://maliapi.215.im/v1/messages/mark-read?address=alias%40example.com",
      expect.objectContaining({
        method: "POST",
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://maliapi.215.im/v1/messages/msg_1?address=alias%40example.com",
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
