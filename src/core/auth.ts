import type { AuthConfig } from "./types";

export function buildAuthHeaders(auth?: AuthConfig): Record<string, string> {
  if (!auth) {
    return {};
  }

  if (auth.type === "apiKey") {
    return { "X-API-Key": auth.apiKey };
  }

  return { Authorization: `Bearer ${auth.token}` };
}
