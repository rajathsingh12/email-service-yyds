import { describe, expect, it, vi } from "vitest";
import { YydsMailClient } from "../../src";

describe("public endpoints", () => {
  it("calls GET /domains", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ name: "public.example.com" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.public.domains();

    expect(result).toEqual([{ name: "public.example.com" }]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://maliapi.215.im/v1/domains",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("calls the remaining documented public endpoints", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: "plan_1" }]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ monthly: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ enabled: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ inboxes: 12 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    const client = new YydsMailClient({ fetch: fetchMock });

    await client.public.plans();
    await client.public.pricing();
    await client.public.domainRewardConfig();
    await client.public.stats();

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "https://maliapi.215.im/v1/plans",
      expect.objectContaining({ method: "GET" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://maliapi.215.im/v1/pricing",
      expect.objectContaining({ method: "GET" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "https://maliapi.215.im/v1/domain-reward/config",
      expect.objectContaining({ method: "GET" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      "https://maliapi.215.im/v1/stats",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("calls GET /stats through rawRequest", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ inboxes: 12 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = new YydsMailClient({ fetch: fetchMock });
    const result = await client.rawRequest<{ inboxes: number }>({
      method: "GET",
      path: "/stats",
    });

    expect(result.inboxes).toBe(12);
  });
});
