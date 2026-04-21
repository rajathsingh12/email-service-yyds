import type { Transport } from "../core/transport";
import type {
  CreateTemporaryAccountInput,
  RefreshTempTokenResponse,
  TemporaryAccount,
} from "../types/accounts";

function validateCreateTemporaryInput(input: CreateTemporaryAccountInput): void {
  const localPart = input.localPart ?? input.address ?? "";

  if (!input.address && !input.localPart) {
    throw new Error("address or localPart is required");
  }

  if (input.domain && input.wildcardRuleId) {
    throw new Error("domain and wildcardRuleId cannot be used together");
  }

  if (input.subdomainLabel && !input.wildcardRuleId) {
    throw new Error("subdomainLabel can only be used with wildcardRuleId");
  }

  if (input.wildcardRuleId && localPart.includes("@")) {
    throw new Error("address must be local-part only when wildcardRuleId is used");
  }
}

export class AccountsResource {
  constructor(private readonly transport: Transport) {}

  async createTemporary(
    input: CreateTemporaryAccountInput,
  ): Promise<TemporaryAccount> {
    validateCreateTemporaryInput(input);
    const body = {
      ...input,
      localPart: input.localPart ?? input.address,
      subdomain: input.subdomain ?? input.subdomainLabel,
    };

    return this.transport.request({
      method: "POST",
      path: "/accounts",
      body,
    });
  }

  refreshTempToken(
    input?: string | { address: string },
  ): Promise<RefreshTempTokenResponse> {
    const body =
      typeof input === "string" ? { address: input } : input;

    return this.transport.request({
      method: "POST",
      path: "/token",
      body,
    });
  }

  me(): Promise<TemporaryAccount> {
    return this.transport.request({
      method: "GET",
      path: "/accounts/me",
    });
  }

  get(id: string): Promise<TemporaryAccount> {
    return this.transport.request({
      method: "GET",
      path: `/accounts/${id}`,
    });
  }

  remove(id: string): Promise<void> {
    return this.transport.request({
      method: "DELETE",
      path: `/accounts/${id}`,
    });
  }
}
