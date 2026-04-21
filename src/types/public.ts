export interface PublicDomain {
  name?: string;
  domain?: string;
  [key: string]: unknown;
}

export interface PublicPlan {
  id?: string;
  name?: string;
  [key: string]: unknown;
}

export interface PublicPricing {
  [key: string]: unknown;
}

export interface DomainRewardConfig {
  [key: string]: unknown;
}

export interface PublicStats {
  [key: string]: unknown;
}
