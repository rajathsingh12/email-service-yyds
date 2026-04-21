import "../../dev/load-env";

import { describe, expect, it } from "vitest";

import {
  getAddressPrefix,
  getRequiredLiveAuth,
  getTempAuth,
  getTestDomain,
  getWebhookUrl,
} from "../../dev/live-config";
import { YydsMailClient } from "../../src";

describe("YYDS Mail live integration", () => {
  const auth = getRequiredLiveAuth();

  it("calls public endpoints and authenticated webhook list", async () => {
    const client = new YydsMailClient({ auth });

    const domains = await client.public.domains();
    const plans = await client.public.plans();
    const pricing = await client.public.pricing();
    const stats = await client.public.stats();
    const webhooks = await client.webhooks.list();

    expect(Array.isArray(domains)).toBe(true);
    expect(Array.isArray(plans)).toBe(true);
    expect(pricing).toBeTruthy();
    expect(stats).toBeTruthy();
    expect(Array.isArray(webhooks)).toBe(true);
  });

  it("creates a temporary inbox with authenticated credentials when a domain is available", async () => {
    const client = new YydsMailClient({ auth });
    const domains = await client.public.domains();
    const domain =
      getTestDomain() ??
      (Array.isArray(domains)
        ? domains.find(
            (item) => typeof item.domain === "string" && item.domain.length > 0,
          )?.domain
        : undefined);

    expect(domain).toBeTruthy();

    const created = await client.accounts.createTemporary({
      address: `${getAddressPrefix()}-${Date.now().toString(36)}`,
      domain: String(domain),
    });

    expect(created).toBeTruthy();
  });

  it("runs webhook create/update/test/regenerate/delete when YYDS_WEBHOOK_URL is configured", async () => {
    const webhookUrl = getWebhookUrl();
    if (!webhookUrl || auth.type !== "jwt") {
      return;
    }

    const client = new YydsMailClient({ auth });
    const created = await client.webhooks.create({ url: webhookUrl });

    expect(created).toBeTruthy();
    expect(typeof created.id).toBe("string");

    const id = String(created.id);

    const updated = await client.webhooks.update(id, { url: webhookUrl });
    expect(updated).toBeTruthy();

    const tested = await client.webhooks.test(id);
    expect(tested).toBeTruthy();

    const regenerated = await client.webhooks.regenerateSecret(id);
    expect(regenerated).toBeTruthy();

    await expect(client.webhooks.delete(id)).resolves.toBeUndefined();
  });

  it("runs temp-token account and message checks when YYDS_TEMP_TOKEN is configured", async () => {
    const tempAuth = getTempAuth();
    if (!tempAuth) {
      return;
    }

    const client = new YydsMailClient({ auth: tempAuth });
    const me = await client.accounts.me();

    expect(me).toBeTruthy();

    if (typeof me.address === "string" && me.address.length > 0) {
      const messages = await client.messages.list({ address: me.address });
      expect(Array.isArray(messages)).toBe(true);
    }
  });
});
