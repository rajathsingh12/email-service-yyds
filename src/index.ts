export { YydsMailClient } from "./client";
export type {
  ApiKeyAuth,
  AuthConfig,
  ClientConfig,
  JwtAuth,
  RequestOptions,
  TempTokenAuth,
} from "./core/types";
export { ApiError } from "./core/errors";
export type {
  CreateTemporaryAccountInput,
  RefreshTempTokenResponse,
  TemporaryAccount,
} from "./types/accounts";
export type {
  MailMessage,
  MarkReadInput,
  MessageQuery,
  MessageSource,
  UpdateMessageInput,
} from "./types/messages";
export type {
  DomainRewardConfig,
  PublicDomain,
  PublicPlan,
  PublicPricing,
  PublicStats,
} from "./types/public";
export type {
  CreateWebhookInput,
  RegenerateSecretResponse,
  UpdateWebhookInput,
  Webhook,
} from "./types/webhooks";
