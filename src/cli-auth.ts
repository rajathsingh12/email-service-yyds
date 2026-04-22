import { config } from "dotenv";

import type { AuthConfig, ClientConfig, TempTokenAuth } from "./index";

config({ path: ".env.local", override: false });
config({ path: ".env", override: false });

export interface CommonCliOptions {
  apiKey?: string;
  json?: boolean;
  jwt?: string;
  raw?: boolean;
  tempToken?: string;
  baseUrl?: string;
}

export function createClientConfigFromOptions(
  options: CommonCliOptions,
): ClientConfig {
  const apiKey = options.apiKey?.trim() || process.env.YYDS_API_KEY?.trim();
  if (apiKey) {
    return {
      baseUrl: options.baseUrl,
      auth: { type: "apiKey", apiKey },
    };
  }

  const jwt = options.jwt?.trim() || process.env.YYDS_JWT?.trim();
  if (jwt) {
    return {
      baseUrl: options.baseUrl,
      auth: { type: "jwt", token: jwt },
    };
  }

  const tempToken =
    options.tempToken?.trim() || process.env.YYDS_TEMP_TOKEN?.trim();
  if (tempToken) {
    const tempAddress = process.env.YYDS_TEMP_ADDRESS?.trim();
    const auth: TempTokenAuth = {
      type: "tempToken",
      token: tempToken,
    };

    if (tempAddress) {
      auth.refreshTempToken = async () => {
        const mod = await import("./client");
        const refreshClient = new mod.YydsMailClient({
          auth: { type: "tempToken", token: tempToken },
          baseUrl: options.baseUrl,
        });
        const refreshed = await refreshClient.accounts.refreshTempToken(
          tempAddress,
        );
        return String(refreshed.token ?? "");
      };
    }

    return {
      baseUrl: options.baseUrl,
      auth,
    };
  }

  return { baseUrl: options.baseUrl };
}

export function requireAuthConfig(options: CommonCliOptions): ClientConfig {
  const config = createClientConfigFromOptions(options);
  if (!config.auth) {
    throw new Error(
      "Missing authentication. Pass --api-key, --jwt, or --temp-token, or set YYDS_API_KEY / YYDS_JWT / YYDS_TEMP_TOKEN.",
    );
  }

  return config;
}
