import "./load-env";

import type { AuthConfig, TempTokenAuth } from "../src";

export function getJwtAuth(): Extract<AuthConfig, { type: "jwt" }> | undefined {
  const jwt = process.env.YYDS_JWT?.trim();
  if (!jwt) {
    return undefined;
  }

  return { type: "jwt", token: jwt };
}

export function getApiKeyAuth(): Extract<AuthConfig, { type: "apiKey" }> | undefined {
  const apiKey = process.env.YYDS_API_KEY?.trim();
  if (!apiKey) {
    return undefined;
  }

  return { type: "apiKey", apiKey };
}

export function getLiveAuth(): AuthConfig | undefined {
  const apiKeyAuth = getApiKeyAuth();
  if (apiKeyAuth) {
    return apiKeyAuth;
  }

  const jwtAuth = getJwtAuth();
  if (jwtAuth) {
    return jwtAuth;
  }

  return undefined;
}

export function getTempAuth(): TempTokenAuth | undefined {
  const token = process.env.YYDS_TEMP_TOKEN?.trim();
  if (!token) {
    return undefined;
  }

  return { type: "tempToken", token };
}

export function getRequiredLiveAuth(): AuthConfig {
  const auth = getLiveAuth();
  if (!auth) {
    throw new Error(
      "Missing YYDS live credentials. Set YYDS_API_KEY or YYDS_JWT in .env.local.",
    );
  }

  return auth;
}

export function getWebhookUrl(): string | undefined {
  const value = process.env.YYDS_WEBHOOK_URL?.trim();
  return value || undefined;
}

export function getTestDomain(): string | undefined {
  const value = process.env.YYDS_TEST_DOMAIN?.trim();
  return value || undefined;
}

export function getAddressPrefix(): string {
  return process.env.YYDS_TEST_ADDRESS_PREFIX?.trim() || "yyds-sdk";
}
