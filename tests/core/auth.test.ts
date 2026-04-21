import { describe, expect, it } from "vitest";
import { buildAuthHeaders } from "../../src/core/auth";

describe("buildAuthHeaders", () => {
  it("builds api key headers", () => {
    const headers = buildAuthHeaders({ type: "apiKey", apiKey: "AC-123" });
    expect(headers["X-API-Key"]).toBe("AC-123");
  });

  it("builds jwt bearer headers", () => {
    const headers = buildAuthHeaders({ type: "jwt", token: "jwt-token" });
    expect(headers.Authorization).toBe("Bearer jwt-token");
  });

  it("builds temp token bearer headers", () => {
    const headers = buildAuthHeaders({ type: "tempToken", token: "temp-token" });
    expect(headers.Authorization).toBe("Bearer temp-token");
  });
});
