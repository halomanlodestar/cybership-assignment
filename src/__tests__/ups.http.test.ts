/** @format */

/**
 * ups.http.test.ts
 *
 * Unit tests for UPSHttpClient — every HTTP error path.
 * OAuthClient is replaced by a simple stub so tests stay focused on
 * HTTP-layer behaviour only.
 *
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { UPSHttpClient } from "../clients/providers/ups.http";
import type { OAuthClient } from "../clients/auth/oauth";
import {
  NetworkError,
  ProviderError,
  RateLimitError,
} from "../errors/shipping";
import { upsRateResponse, upsErrorBody } from "./fixtures";

const BASE_URL = "https://onlinetools.ups.com";
const RATE_PATH = "/rating/v2403/Rate";

/** Minimal OAuthClient stub — controls exactly what token is returned. */
function buildAuthStub(token = "stub-token") {
  return {
    getToken: vi.fn().mockResolvedValue(token),
    forceRefresh: vi.fn().mockResolvedValue("refreshed-token"),
  } as unknown as OAuthClient;
}

describe("UPSHttpClient", () => {
  let mock: MockAdapter;
  let axiosInstance: ReturnType<typeof axios.create>;

  beforeEach(() => {
    axiosInstance = axios.create({ baseURL: BASE_URL });
    mock = new MockAdapter(axiosInstance);
  });

  it("attaches the Bearer token from OAuthClient to every request", async () => {
    let capturedAuth: string | undefined;

    mock.onPost(RATE_PATH).reply((config) => {
      capturedAuth = config.headers?.Authorization as string;
      return [200, upsRateResponse];
    });

    const auth = buildAuthStub("my-token");
    const client = new UPSHttpClient(auth, BASE_URL, axiosInstance);
    await client.post(RATE_PATH, {});

    expect(capturedAuth).toBe("Bearer my-token");
  });

  it("calls forceRefresh() on 401 and retries the request once", async () => {
    let callCount = 0;

    mock.onPost(RATE_PATH).reply(() => {
      callCount++;
      if (callCount === 1) return [401, {}];
      return [200, upsRateResponse];
    });

    const auth = buildAuthStub();
    const client = new UPSHttpClient(auth, BASE_URL, axiosInstance);
    await client.post(RATE_PATH, {});

    expect(auth.forceRefresh).toHaveBeenCalledTimes(1);
    expect(callCount).toBe(2);
  });

  it("throws ProviderError when 401 persists after a single refresh", async () => {
    mock.onPost(RATE_PATH).reply(401, {});

    const auth = buildAuthStub();
    const client = new UPSHttpClient(auth, BASE_URL, axiosInstance);

    await expect(client.post(RATE_PATH, {})).rejects.toBeInstanceOf(
      ProviderError,
    );
    // Must not have retried more than once
    expect(auth.forceRefresh).toHaveBeenCalledTimes(1);
  });

  it("throws ProviderError with UPS error details on a 400 response", async () => {
    mock.onPost(RATE_PATH).reply(400, upsErrorBody);

    const client = new UPSHttpClient(buildAuthStub(), BASE_URL, axiosInstance);
    const err = await client.post(RATE_PATH, {}).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ProviderError);
    const providerErr = err as ProviderError;
    expect(providerErr.httpStatus).toBe(400);
    expect(providerErr.details[0]?.code).toBe("111210");
  });

  it("throws RateLimitError on HTTP 429", async () => {
    mock.onPost(RATE_PATH).reply(429, {});

    const client = new UPSHttpClient(buildAuthStub(), BASE_URL, axiosInstance);
    await expect(client.post(RATE_PATH, {})).rejects.toBeInstanceOf(
      RateLimitError,
    );
  });

  it("throws ProviderError with empty details on an unrecognised 500 body", async () => {
    mock.onPost(RATE_PATH).reply(500, "<html>gateway error</html>");

    const client = new UPSHttpClient(buildAuthStub(), BASE_URL, axiosInstance);
    const err = await client.post(RATE_PATH, {}).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ProviderError);
    expect((err as ProviderError).httpStatus).toBe(500);
    expect((err as ProviderError).details).toHaveLength(0);
  });

  it("throws NetworkError when no response is received", async () => {
    mock.onPost(RATE_PATH).networkError();

    const client = new UPSHttpClient(buildAuthStub(), BASE_URL, axiosInstance);
    await expect(client.post(RATE_PATH, {})).rejects.toBeInstanceOf(
      NetworkError,
    );
  });

  it("throws NetworkError on request timeout", async () => {
    mock.onPost(RATE_PATH).timeout();

    const client = new UPSHttpClient(buildAuthStub(), BASE_URL, axiosInstance);
    await expect(client.post(RATE_PATH, {})).rejects.toBeInstanceOf(
      NetworkError,
    );
  });
});
