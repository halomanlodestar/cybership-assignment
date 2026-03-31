/** @format */

/**
 * oauth.test.ts
 *
 * Unit tests for OAuthClient — token lifecycle only.
 * The global axios instance is mocked so no real HTTP is made.
 *
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { OAuthClient } from "../clients/auth/oauth";
import { AuthError } from "../errors/shipping";
import { tokenResponse } from "./fixtures";

const AUTH_URL = "https://onlinetools.ups.com/security/v1/oauth/token";

function buildClient() {
  return new OAuthClient({
    clientId: "test-id",
    clientSecret: "test-secret",
    authUrl: AUTH_URL,
    provider: "UPS",
  });
}

describe("OAuthClient", () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(axios);
  });

  it("acquires a token from the auth endpoint on first call", async () => {
    mock.onPost(AUTH_URL).reply(200, tokenResponse);

    const client = buildClient();
    const token = await client.getToken();

    expect(token).toBe("test-token-xyz");
  });

  it("caches the token and does not make a second HTTP request", async () => {
    let callCount = 0;

    mock.onPost(AUTH_URL).reply(() => {
      callCount++;
      return [200, tokenResponse];
    });

    const client = buildClient();
    await client.getToken();
    await client.getToken();

    expect(callCount).toBe(1);
  });

  it("forceRefresh() drops the cache and fetches a fresh token", async () => {
    let callCount = 0;

    mock.onPost(AUTH_URL).reply(() => {
      callCount++;
      return [200, { ...tokenResponse, access_token: `token-${callCount}` }];
    });

    const client = buildClient();
    const first = await client.getToken(); // acquires
    const second = await client.forceRefresh(); // must re-acquire

    expect(callCount).toBe(2);
    expect(first).toBe("token-1");
    expect(second).toBe("token-2");
  });

  it("throws AuthError when the token endpoint returns 401", async () => {
    mock.onPost(AUTH_URL).reply(401, {
      error: "invalid_client",
      error_description: "Client authentication failed",
    });

    const client = buildClient();

    await expect(client.getToken()).rejects.toBeInstanceOf(AuthError);
  });

  it("throws AuthError when the network is unreachable", async () => {
    mock.onPost(AUTH_URL).networkError();

    const client = buildClient();

    await expect(client.getToken()).rejects.toBeInstanceOf(AuthError);
  });

  it("re-acquires the token once it enters the 30s expiry buffer", async () => {
    vi.useFakeTimers();

    let callCount = 0;
    mock.onPost(AUTH_URL).reply(() => {
      callCount++;
      return [200, { ...tokenResponse, expires_in: 60 }];
    });

    const client = buildClient();
    await client.getToken();
    expect(callCount).toBe(1);

    vi.advanceTimersByTime(31_000);

    await client.getToken();
    expect(callCount).toBe(2);

    vi.useRealTimers();
  });
});
