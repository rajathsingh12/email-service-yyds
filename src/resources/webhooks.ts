import type { Transport } from "../core/transport";
import type {
  CreateWebhookInput,
  RegenerateSecretResponse,
  UpdateWebhookInput,
  Webhook,
  WebhookListData,
} from "../types/webhooks";

export class WebhooksResource {
  constructor(private readonly transport: Transport) {}

  list(): Promise<Webhook[]> {
    return this.transport
      .request<WebhookListData>({
        method: "GET",
        path: "/me/webhooks",
      })
      .then((data) => data.webhooks ?? []);
  }

  create(input: CreateWebhookInput): Promise<Webhook> {
    return this.transport.request({
      method: "POST",
      path: "/me/webhooks",
      body: input,
    });
  }

  update(id: string, input: UpdateWebhookInput): Promise<Webhook> {
    return this.transport.request({
      method: "PATCH",
      path: `/me/webhooks/${id}`,
      body: input,
    });
  }

  delete(id: string): Promise<void> {
    return this.transport.request({
      method: "DELETE",
      path: `/me/webhooks/${id}`,
    });
  }

  test(id: string): Promise<Record<string, unknown>> {
    return this.transport.request({
      method: "POST",
      path: `/me/webhooks/${id}/test`,
    });
  }

  regenerateSecret(id: string): Promise<RegenerateSecretResponse> {
    return this.transport.request({
      method: "POST",
      path: `/me/webhooks/${id}/regenerate-secret`,
    });
  }
}
