import { Transport } from "./core/transport";
import type { ClientConfig, RequestOptions } from "./core/types";
import { AccountsResource } from "./resources/accounts";
import { MessagesResource } from "./resources/messages";
import { PublicResource } from "./resources/public";

export class YydsMailClient {
  readonly accounts: AccountsResource;
  readonly messages: MessagesResource;
  readonly public: PublicResource;
  protected readonly transport: Transport;

  constructor(config: ClientConfig = {}) {
    this.transport = new Transport(config);
    this.accounts = new AccountsResource(this.transport);
    this.messages = new MessagesResource(this.transport);
    this.public = new PublicResource(this.transport);
  }

  rawRequest<TResponse, TBody = unknown>(
    options: RequestOptions<TBody>,
  ): Promise<TResponse> {
    return this.transport.request<TResponse, TBody>(options);
  }
}
