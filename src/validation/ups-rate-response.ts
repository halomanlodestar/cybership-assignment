/** @format */

import { ProviderError } from "../errors/shipping";
import { UPSRateResponseSchema } from "../types/providers/ups.types";
import type { UPSRateResponse } from "../types/providers/ups.types";

/**
 * Validates the raw body returned by the UPS Rate API against
 * `UPSRateResponseSchema`.
 *
 * Throws `ProviderError` (HTTP 200) when the shape doesn't match — this
 * indicates a breaking API change or an undocumented response variant.
 * Returns the strongly-typed `UPSRateResponse` on success.
 */
export function validateUPSRateResponse(raw: unknown): UPSRateResponse {
  const result = UPSRateResponseSchema.safeParse(raw);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      code: "SCHEMA_MISMATCH",
      message: `${issue.path.join(".")}: ${issue.message}`,
    }));

    throw new ProviderError(
      `UPS: response validation failed — ${details[0]?.message ?? "unexpected shape"}`,
      "UPS",
      200,
      details,
    );
  }

  return result.data;
}
