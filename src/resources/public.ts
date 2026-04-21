import type { Transport } from "../core/transport";
import type {
  DomainRewardConfig,
  PublicDomain,
  PublicPlan,
  PublicPricing,
  PublicStats,
} from "../types/public";

export class PublicResource {
  constructor(private readonly transport: Transport) {}

  domains(): Promise<PublicDomain[]> {
    return this.transport.request({ method: "GET", path: "/domains" });
  }

  plans(): Promise<PublicPlan[]> {
    return this.transport.request({ method: "GET", path: "/plans" });
  }

  pricing(): Promise<PublicPricing> {
    return this.transport.request({ method: "GET", path: "/pricing" });
  }

  domainRewardConfig(): Promise<DomainRewardConfig> {
    return this.transport.request({
      method: "GET",
      path: "/domain-reward/config",
    });
  }

  stats(): Promise<PublicStats> {
    return this.transport.request({ method: "GET", path: "/stats" });
  }
}
