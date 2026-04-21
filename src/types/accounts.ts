export interface CreateTemporaryAccountInput {
  address?: string;
  localPart?: string;
  domain?: string;
  subdomain?: string;
  wildcardRuleId?: string;
  subdomainLabel?: string;
}

export interface TemporaryAccount {
  id?: string;
  address?: string;
  [key: string]: unknown;
}

export interface RefreshTempTokenResponse {
  token?: string;
  [key: string]: unknown;
}
