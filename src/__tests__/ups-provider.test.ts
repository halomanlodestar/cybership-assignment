/** @format */

/**
 * ups-provider.test.ts
 *
 * End-to-end integration tests for UPSShippingProvider.
 * All layers run real production code — only the network is intercepted.
 *
 * This file intentionally stays thin: it tests the things only the provider
 * orchestrates (wiring + validation gates). HTTP error paths and transformer
 * correctness are covered in their own focused test files.
 *
 */

import { describe, it, expect } from "vitest";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { OAuthClient } from "../clients/auth/oauth";
import { UPSHttpClient } from "../clients/providers/ups.http";
import { UPSShippingProvider } from "../providers/ups/ups.provider";
import {
  NetworkError,
  ProviderError,
  RateLimitError,
  ValidationError,
} from "../errors/shipping";
import {
  validRateRequest,
  tokenResponse,
  upsRateResponse,
  upsErrorBody,
} from "./fixtures";

const AUTH_URL = "https://onlinetools.ups.com/security/v1/oauth/token";
const BASE_URL = "https://onlinetools.ups.com";
const RATE_PATH = "/rating/v2403/Rate";

function buildProvider() {
  const axiosInstance = axios.create({ baseURL: BASE_URL });
  const rateMock = new MockAdapter(axiosInstance);

  // Stub global axios for OAuthClient token requests
  const globalMock = new MockAdapter(axios);
  globalMock.onPost(AUTH_URL).reply(200, tokenResponse);

  const auth = new OAuthClient({
    clientId: "test-id",
    clientSecret: "test-secret",
    authUrl: AUTH_URL,
    provider: "UPS",
  });
  const http = new UPSHttpClient(auth, BASE_URL, axiosInstance);
  const provider = new UPSShippingProvider(auth, BASE_URL, http);

  return { provider, rateMock };
}

describe("UPSShippingProvider (end-to-end)", () => {
  it("returns RateQuote[] for a valid request and successful UPS response", async () => {
    const { provider, rateMock } = buildProvider();
    rateMock.onPost(RATE_PATH).reply(200, upsRateResponse);

    const quotes = await provider.getRates(validRateRequest);

    expect(quotes).toHaveLength(1);
    expect(quotes[0]).toMatchObject({
      provider: "UPS",
      serviceCode: "03",
      totalCharge: { amount: "12.50", currency: "USD" },
    });
  });

  it("throws ValidationError and makes no HTTP call when input is invalid", async () => {
    const { provider, rateMock } = buildProvider();

    let httpCalled = false;
    rateMock.onPost(RATE_PATH).reply(() => {
      httpCalled = true;
      return [200, upsRateResponse];
    });

    const badRequest = {
      ...validRateRequest,
      accountNumber: "", // empty — fails validation
    };

    const err = await provider.getRates(badRequest).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ValidationError);
    expect(httpCalled).toBe(false);
  });

  it("throws ProviderError when the 200 response body fails schema validation", async () => {
    const { provider, rateMock } = buildProvider();
    rateMock.onPost(RATE_PATH).reply(200, { unexpected: true });

    const err = await provider
      .getRates(validRateRequest)
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ProviderError);
    const details = (err as ProviderError).details;
    expect(details.some((d) => d.code === "SCHEMA_MISMATCH")).toBe(true);
  });

  // --- Dependency error propagation ---
  // These tests verify the provider does not swallow or rewrap errors that
  // originate in the HTTP layer. Unit tests prove the HTTP client throws the
  // right types; these tests prove getRate() surfaces them unchanged.

  it("propagates NetworkError when UPS is unreachable", async () => {
    const { provider, rateMock } = buildProvider();
    rateMock.onPost(RATE_PATH).networkError();

    const err = await provider
      .getRates(validRateRequest)
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(NetworkError);
  });

  it("propagates RateLimitError when UPS returns 429", async () => {
    const { provider, rateMock } = buildProvider();
    rateMock.onPost(RATE_PATH).reply(429, upsErrorBody);

    const err = await provider
      .getRates(validRateRequest)
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(RateLimitError);
  });

  it("propagates ProviderError when UPS returns a 4xx error response", async () => {
    const { provider, rateMock } = buildProvider();
    rateMock.onPost(RATE_PATH).reply(400, upsErrorBody);

    const err = await provider
      .getRates(validRateRequest)
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ProviderError);
    expect((err as ProviderError).httpStatus).toBe(400);
  });
});
