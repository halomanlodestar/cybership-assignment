/** @format */

export abstract class ShippingError extends Error {
  abstract readonly code: string;
  readonly provider: string;

  constructor(message: string, provider: string, cause?: unknown) {
    super(message);

    this.name = this.constructor.name;
    this.provider = provider;

    if (cause !== undefined) this.cause = cause;
  }
}

/**
 * OAuth token acquisition or refresh failed (HTTP 401 from UPS).
 * The auth layer should drop the cached token before throwing this.
 */
export class AuthError extends ShippingError {
  readonly code = "AUTH_ERROR";
}

/**
 * Network-level failure: timeout, DNS, connection refused, etc.
 * No HTTP response was received.
 */
export class NetworkError extends ShippingError {
  readonly code = "NETWORK_ERROR";
}

/**
 * HTTP 429 — the carrier is throttling requests.
 * Caller should back off before retrying.
 */
export class RateLimitError extends ShippingError {
  readonly code = "RATE_LIMIT_ERROR";
}

/**
 * Input failed Zod validation before any external call was made.
 * `details` contains the individual field errors.
 */
export class ValidationError extends ShippingError {
  readonly code = "VALIDATION_ERROR";
  readonly details: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    provider: string,
    details: Array<{ field: string; message: string }>,
    cause?: unknown,
  ) {
    super(message, provider, cause);
    this.details = details;
  }
}

/**
 * The carrier returned an error response (HTTP 400, 403, 5xx, or malformed body).
 * `details` is the raw array of `{ code, message }` objects from the UPS error response.
 * Empty for 5xx or unparseable responses.
 */
export class ProviderError extends ShippingError {
  readonly code = "PROVIDER_ERROR";
  readonly httpStatus: number;
  readonly details: Array<{ code: string; message: string }>;

  constructor(
    message: string,
    provider: string,
    httpStatus: number,
    details: Array<{ code: string; message: string }> = [],
    cause?: unknown,
  ) {
    super(message, provider, cause);
    this.httpStatus = httpStatus;
    this.details = details;
  }
}
