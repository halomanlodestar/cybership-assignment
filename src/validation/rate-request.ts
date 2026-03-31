/** @format */

import { z } from "zod";
import { ValidationError } from "../errors/shipping";
import type { RateRequest } from "../types/domain";

const AddressSchema = z.object({
  name: z.string().min(1, "name is required"),
  addressLines: z
    .array(z.string().min(1))
    .min(1, "at least one address line is required")
    .max(3, "maximum 3 address lines"),
  city: z.string().min(1, "city is required"),
  stateProvinceCode: z
    .string()
    .length(2, "stateProvinceCode must be 2 characters (ISO)"),
  postalCode: z.string().min(1, "postalCode is required"),
  countryCode: z.string().length(2, "countryCode must be 2 characters (ISO)"),
});

const DimensionsSchema = z.object({
  length: z.number().positive("length must be positive"),
  width: z.number().positive("width must be positive"),
  height: z.number().positive("height must be positive"),
  unit: z.enum(["IN", "CM"], {
    error: 'dimensions unit must be "IN" or "CM"',
  }),
});

const WeightSchema = z.object({
  value: z.number().positive("weight value must be positive"),
  unit: z.enum(["LBS", "KGS"], {
    error: 'weight unit must be "LBS" or "KGS"',
  }),
});

const PackageSchema = z.object({
  dimensions: DimensionsSchema,
  weight: WeightSchema,
});

export const RateRequestSchema = z.object({
  shipper: AddressSchema,
  shipTo: AddressSchema,
  shipFrom: AddressSchema,
  serviceCode: z.string().optional(),
  package: PackageSchema,
  accountNumber: z.string().min(1, "accountNumber is required"),
});

/**
 * Validates a `RateRequest` against the domain schema.
 * Throws `ValidationError` with field-level details on failure.
 * Returns the parsed (type-safe) value on success.
 */
export function validateRateRequest(
  input: unknown,
  provider = "UPS",
): RateRequest {
  const result = RateRequestSchema.safeParse(input);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));

    throw new ValidationError(
      `${provider}: invalid rate request — ${details[0]?.message ?? "validation failed"}`,
      provider,
      details,
    );
  }

  return result.data;
}
