/** @format */

import axios from "axios";
import { AuthError } from "../errors/shipping";

interface TokenCache {
  accessToken: string;
  /** Absolute expiry timestamp in ms (Date.now() scale) */
  expiresAt: number;
}

type OAuthApiReponse = {
  access_token: string;
  expires_in: number;
  token_type: string;
};

/** Refresh 30s before actual expiry to avoid race conditions on slow networks. */
const EXPIRY_BUFFER_MS = 30_000;

/**
 * Generic OAuth 2.0 client-credentials flow client.
 *
 * The client-credentials flow is identical across providers that support it
 * (UPS, FedEx, etc.) — POST clientId + clientSecret to the token endpoint,
 * receive an access_token + expires_in. Only the `authUrl` varies per provider.
 *
 * Usage:
 * ```ts
 * const auth = new OAuthClient({ clientId, clientSecret, authUrl, provider: "UPS" });
 * const token = await auth.getToken(); // cached automatically
 * ```
 */
export class OAuthClient {
  private cache: TokenCache | null = null;

  constructor(
    private readonly config: {
      clientId: string;
      clientSecret: string;
      authUrl: string;
      /** Used in error messages to identify which provider's auth failed. */
      provider: string;
    },
  ) {}

  /**
   * Returns a valid Bearer token, acquiring or refreshing transparently.
   * Throws `AuthError` if the token endpoint returns an error.
   */
  async getToken(): Promise<string> {
    if (this.cache && Date.now() < this.cache.expiresAt - EXPIRY_BUFFER_MS) {
      return this.cache.accessToken;
    }

    return this.acquireToken();
  }

  /**
   * Drops the cached token and forces a fresh acquisition.
   * Called by the HTTP layer on a 401 mid-request.
   */
  async forceRefresh(): Promise<string> {
    this.cache = null;
    return this.acquireToken();
  }

  private async acquireToken(): Promise<string> {
    const { clientId, clientSecret, authUrl, provider } = this.config;
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString(
      "base64",
    );

    try {
      const response = await axios.post<OAuthApiReponse>(
        authUrl,
        new URLSearchParams({ grant_type: "client_credentials" }),
        {
          headers: {
            Authorization: `Basic ${credentials}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
        },
      );

      const { access_token, expires_in } = response.data;

      this.cache = {
        accessToken: access_token,
        expiresAt: Date.now() + expires_in * 1000,
      };

      return access_token;
    } catch (err) {
      this.cache = null;

      if (axios.isAxiosError(err) && err.response) {
        const status = err.response.status;
        const message =
          (err.response.data as { error_description?: string })
            .error_description ?? "Token acquisition failed";

        throw new AuthError(
          `${provider} auth failed (HTTP ${status}): ${message}`,
          provider,
          err,
        );
      }

      throw new AuthError(
        `${provider} auth failed: network error`,
        provider,
        err,
      );
    }
  }
}
