export interface Webhook {
  id?: string;
  url?: string;
  [key: string]: unknown;
}

export interface CreateWebhookInput {
  url: string;
  [key: string]: unknown;
}

export interface UpdateWebhookInput {
  [key: string]: unknown;
}

export interface RegenerateSecretResponse {
  secret?: string;
  [key: string]: unknown;
}

export interface WebhookListData {
  webhooks?: Webhook[];
  total?: number;
}
