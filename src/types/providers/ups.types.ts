/** @format */

import { z } from "zod";

// ─── Shared ───────────────────────────────────────────────────────────────────

const UPSMonetaryValueSchema = z.object({
  CurrencyCode: z.string(),
  MonetaryValue: z.string(),
});

const UPSUnitOfMeasurementSchema = z.object({
  Code: z.string(),
  Description: z.string(),
});

/**
 * UPS address. AddressLine accepts up to 3 lines, each 1–35 chars.
 * CountryCode and StateProvinceCode must be exactly 2 chars (ISO codes).
 */
const UPSAddressSchema = z.object({
  AddressLine: z.array(z.string().min(1).max(35)).min(1).max(3),
  City: z.string().min(1).max(30),
  StateProvinceCode: z.string().length(2),
  PostalCode: z.string().min(1).max(9),
  CountryCode: z.string().length(2),
});

// ─── Rate Request ─────────────────────────────────────────────────────────────

const UPSTransactionReferenceSchema = z.object({
  /** Echoed back in the response — used to correlate request/response pairs. */
  CustomerContext: z.string().min(1).max(512),
});

const UPSRequestSchema = z.object({
  TransactionReference: UPSTransactionReferenceSchema.optional(),
});

const UPSShipperSchema = z.object({
  Name: z.string().min(1).max(35),
  /** UPS account number — exactly 6 chars. Required for negotiated rates. */
  ShipperNumber: z.string().length(6),
  Address: UPSAddressSchema,
});

const UPSShipToSchema = z.object({
  Name: z.string().min(1).max(35),
  Address: UPSAddressSchema,
});

const UPSShipFromSchema = z.object({
  Name: z.string().min(1).max(35),
  Address: UPSAddressSchema,
});

const UPSBillShipperSchema = z.object({
  /** Must be the same account number as Shipper/ShipperNumber — exactly 6 chars. */
  AccountNumber: z.string().length(6),
});

const UPSShipmentChargeSchema = z.object({
  /**
   * Charge type.
   * - "01" = Transportation
   * - "02" = Duties and Taxes
   */
  Type: z.enum(["01", "02"]),
  BillShipper: UPSBillShipperSchema,
});

const UPSPaymentDetailsSchema = z.object({
  ShipmentCharge: UPSShipmentChargeSchema,
});

const UPSDimensionsSchema = z.object({
  UnitOfMeasurement: z.object({
    /** "IN" = Inches | "CM" = Centimeters */
    Code: z.enum(["IN", "CM"]),
    Description: z.string().min(1).max(35),
  }),
  /** Up to 6 digits, 2 decimal places of significance. e.g. "10.50" */
  Length: z.string().min(1).max(9),
  Width: z.string().min(1).max(9),
  Height: z.string().min(1).max(9),
});

const UPSPackageWeightSchema = z.object({
  UnitOfMeasurement: z.object({
    /**
     * - "LBS" = Pounds (default)
     * - "KGS" = Kilograms
     * - "OZS" = Ounces (Worldwide Economy DDU only)
     */
    Code: z.enum(["LBS", "KGS", "OZS"]),
    Description: z.string().min(1).max(35),
  }),
  /** Actual package weight — 1–6 chars. e.g. "1.5" */
  Weight: z.string().min(1).max(6),
});

const UPSPackagingTypeSchema = z.object({
  /**
   * UPS packaging type code — exactly 2 chars.
   * - "00" = Unknown
   * - "01" = UPS Letter
   * - "02" = Package (customer supplied — required for GFP)
   * - "03" = Tube
   * - "04" = Pak
   * - "21" = Express Box
   * - "24" = 25KG Box
   * - "25" = 10KG Box
   * - "30" = Pallet
   * - "2a" = Small Express Box
   * - "2b" = Medium Express Box
   * - "2c" = Large Express Box
   */
  Code: z.string().length(2),
  Description: z.string().min(1).max(35).optional(),
});

const UPSSimpleRateSchema = z.object({
  Description: z.string(),
  /**
   * Simple Rate box size code.
   * - "XS" = Extra Small
   * - "S"  = Small
   * - "M"  = Medium
   * - "L"  = Large
   * - "XL" = Extra Large
   */
  Code: z.enum(["XS", "S", "M", "L", "XL"]),
});

const UPSPackageSchema = z.object({
  PackagingType: UPSPackagingTypeSchema,
  Dimensions: UPSDimensionsSchema.optional(),
  PackageWeight: UPSPackageWeightSchema,
  /** Present only when using UPS Simple Rate pricing. */
  SimpleRate: UPSSimpleRateSchema.optional(),
});

const UPSServiceSchema = z.object({
  /**
   * UPS service code — exactly 3 chars.
   *
   * Domestic:
   * - "01" = Next Day Air
   * - "02" = 2nd Day Air
   * - "03" = Ground
   * - "12" = 3 Day Select
   * - "13" = Next Day Air Saver
   * - "14" = UPS Next Day Air Early
   * - "59" = 2nd Day Air A.M.
   * - "75" = UPS Heavy Goods
   *
   * International:
   * - "07" = Worldwide Express
   * - "08" = Worldwide Expedited
   * - "11" = Standard
   * - "54" = Worldwide Express Plus
   * - "65" = Saver
   * - "71" = UPS Worldwide Express Freight Midday
   * - "96" = UPS Worldwide Express Freight
   *
   * Required for Rate requests. Omit (use Shop endpoint) for rate shopping all services.
   */
  Code: z.string().length(3),
  Description: z.string().min(1).max(35).optional(),
});

export const UPSShipmentSchema = z.object({
  Shipper: UPSShipperSchema,
  ShipTo: UPSShipToSchema,
  ShipFrom: UPSShipFromSchema,
  PaymentDetails: UPSPaymentDetailsSchema,
  Service: UPSServiceSchema,
  /** Total number of pieces — required for Worldwide Express Freight shipments. */
  NumOfPieces: z.string().optional(),
  Package: z.array(UPSPackageSchema).min(1).max(200),
});

export const UPSRateRequestSchema = z.object({
  RateRequest: z.object({
    Request: UPSRequestSchema,
    Shipment: UPSShipmentSchema,
  }),
});

// ─── Rate Response ────────────────────────────────────────────────────────────

const UPSBillingWeightSchema = z.object({
  UnitOfMeasurement: UPSUnitOfMeasurementSchema,
  Weight: z.string(),
});

const UPSItemizedChargeSchema = z.object({
  Code: z.string(),
  CurrencyCode: z.string(),
  MonetaryValue: z.string(),
  SubType: z.string().optional(),
});

const UPSRatedPackageSchema = z.object({
  BaseServiceCharge: UPSMonetaryValueSchema,
  BillingWeight: UPSBillingWeightSchema,
  ItemizedCharges: z.array(UPSItemizedChargeSchema).optional(),
  ServiceOptionsCharges: UPSMonetaryValueSchema,
  TotalCharges: UPSMonetaryValueSchema,
  TransportationCharges: UPSMonetaryValueSchema,
  Weight: z.string(),
});

const UPSAlertSchema = z.object({
  Code: z.string(),
  Description: z.string(),
});

export const UPSRatedShipmentSchema = z.object({
  BaseServiceCharge: UPSMonetaryValueSchema,
  BillingWeight: UPSBillingWeightSchema,
  RatedPackage: UPSRatedPackageSchema,
  RatedShipmentAlert: z.array(UPSAlertSchema).optional(),
  Service: UPSServiceSchema,
  ServiceOptionsCharges: UPSMonetaryValueSchema,
  TotalCharges: UPSMonetaryValueSchema,
  TransportationCharges: UPSMonetaryValueSchema,
});

export const UPSRateResponseSchema = z.object({
  RateResponse: z.object({
    RatedShipment: UPSRatedShipmentSchema,
    Response: z.object({
      Alert: z.array(UPSAlertSchema).optional(),
      ResponseStatus: z.object({
        /** "1" = Success */
        Code: z.string(),
        Description: z.string(),
      }),
      TransactionReference: z
        .object({ CustomerContext: z.string() })
        .optional(),
    }),
  }),
});

// ─── Error Response ───────────────────────────────────────────────────────────
// Returned for 400 (Invalid Request), 401 (Unauthorized),
// 403 (Blocked Merchant), 429 (Rate Limit Exceeded)

export const UPSErrorResponseSchema = z.object({
  response: z.object({
    errors: z.array(
      z.object({
        code: z.string(),
        message: z.string(),
      }),
    ),
  }),
});

// ─── Inferred TypeScript types ────────────────────────────────────────────────

export type UPSRateRequest = z.infer<typeof UPSRateRequestSchema>;
export type UPSShipment = z.infer<typeof UPSShipmentSchema>;
export type UPSRateResponse = z.infer<typeof UPSRateResponseSchema>;
export type UPSRatedShipment = z.infer<typeof UPSRatedShipmentSchema>;
export type UPSErrorResponse = z.infer<typeof UPSErrorResponseSchema>;
