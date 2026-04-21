import type { Transport } from "../core/transport";
import type {
  CreateTemporaryAccountInput,
  RefreshTempTokenResponse,
  TemporaryAccount,
} from "../types/accounts";

function validateCreateTemporaryInput(input: CreateTemporaryAccountInput): void {
  if (input.domain && input.wildcardRuleId) {
    throw new Error("domain and wildcardRuleId cannot be used together");
  }

  if (input.subdomainLabel && !input.wildcardRuleId) {
    throw new Error("subdomainLabel can only be used with wildcardRuleId");
  }

  if (input.wildcardRuleId && input.address.includes("@")) {
    throw new Error("address must be local-part only when wildcardRuleId is used");
  }
}

export class AccountsResource {
  constructor(private readonly transport: Transport) {}

  async createTemporary(
    input: CreateTemporaryAccountInput,
  ): Promise<TemporaryAccount> {
    validateCreateTemporaryInput(input);
    return this.transport.request({
      method: "POST",
      path: "/accounts",
      body: input,
    });
  }

  refreshTempToken(): Promise<RefreshTempTokenResponse> {
    return this.transport.request({
      method: "POST",
      path: "/token",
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
