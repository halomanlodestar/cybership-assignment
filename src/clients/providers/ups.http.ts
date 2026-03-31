/** @format */

import axios, { type AxiosInstance } from "axios";
import { UPSErrorResponseSchema } from "../../types/providers/ups.types";
import {
  NetworkError,
  ProviderError,
  RateLimitError,
} from "../../errors/shipping";
import type { OAuthClient } from "../auth/oauth";

const PROVIDER = "UPS";

/**
 * Thin axios wrapper for the UPS JSON API.
 *
 * Responsibilities:
 *  - Attaches Bearer token from `OAuthClient` on every request.
 *  - On 401: calls `auth.forceRefresh()` and retries the original request **once**.
 *  - Maps HTTP 429 → `RateLimitError`.
 *  - Maps 4xx/5xx → `ProviderError`, parsing UPS error body when possible.
 *  - Maps network failures (no response) → `NetworkError`.
 */
export class UPSHttpClient {
  private readonly axios: AxiosInstance;

  constructor(
    private readonly auth: OAuthClient,
    baseURL: string,
    /** Optional pre-built instance — used by tests to inject a MockAdapter. */
    instance?: AxiosInstance,
  ) {
    this.axios =
      instance ??
      axios.create({
        baseURL,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });
  }

  async post<TResponse>(path: string, body: unknown): Promise<TResponse> {
    const token = await this.auth.getToken();
    return this.send<TResponse>(path, body, token, false);
  }

  private async send<TResponse>(
    path: string,
    body: unknown,
    token: string,
    isRetry: boolean,
  ): Promise<TResponse> {
    try {
      const response = await this.axios.post<TResponse>(path, body, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return response.data;
    } catch (err) {
      if (!axios.isAxiosError(err)) {
        throw new NetworkError(`${PROVIDER}: unexpected error`, PROVIDER, err);
      }

      if (!err.response) {
        throw new NetworkError(
          `${PROVIDER}: ${err.message ?? "network error"}`,
          PROVIDER,
          err,
        );
      }

      const { status, data } = err.response;

      if (status === 401 && !isRetry) {
        const freshToken = await this.auth.forceRefresh();
        return this.send<TResponse>(path, body, freshToken, true);
      }

      if (status === 429) {
        throw new RateLimitError(
          `${PROVIDER}: rate limit exceeded`,
          PROVIDER,
          err,
        );
      }

      const parsed = UPSErrorResponseSchema.safeParse(data);

      if (parsed.success) {
        const details = parsed.data.response.errors;
        const summary = details
          .map((e) => `[${e.code}] ${e.message}`)
          .join("; ");

        throw new ProviderError(
          `${PROVIDER}: ${summary}`,
          PROVIDER,
          status,
          details,
          err,
        );
      }

      throw new ProviderError(
        `${PROVIDER}: HTTP ${status}`,
        PROVIDER,
        status,
        [],
        err,
      );
    }
  }
}
