import { Transport } from "./core/transport";
import type { ClientConfig, RequestOptions } from "./core/types";
import { PublicResource } from "./resources/public";

export class YydsMailClient {
  readonly public: PublicResource;
  protected readonly transport: Transport;

  constructor(config: ClientConfig = {}) {
    this.transport = new Transport(config);
    this.public = new PublicResource(this.transport);
  }

  rawRequest<TResponse, TBody = unknown>(
    options: RequestOptions<TBody>,
  ): Promise<TResponse> {
    return this.transport.request<TResponse, TBody>(options);
  }
}
