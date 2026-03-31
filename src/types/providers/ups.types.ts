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
  UnitOfMeasurement: z.object({
    /** "LBS" or "KGS" */
    Code: z.string().length(3),
    Description: z.string().min(1).max(35),
  }),
  /** 1–5 chars */
  Weight: z.string().min(1).max(5),
});

/** Alert or RatedShipmentAlert entry — code 1–10 chars, description 1–150 chars */
const UPSAlertSchema = z.object({
  Code: z.string().min(1).max(10),
  Description: z.string().min(1).max(150),
});

const UPSItemizedChargeSchema = z.object({
  /** 3-char identification code */
  Code: z.string().min(1).max(3),
  Description: z.string().min(1).max(50).optional(),
  /** ISO 4217 currency code — 3 chars */
  CurrencyCode: z.string().length(3),
  MonetaryValue: z.string().min(1).max(19),
  SubType: z.string().min(1).max(50).optional(),
});

const UPSRateModifierSchema = z.object({
  /** e.g. "ORM" */
  ModifierType: z.string().min(1).max(3),
  /** e.g. "Origin Modifier" */
  ModifierDesc: z.string().min(1).max(50),
  /** Positive or negative amount string e.g. "-1.00" */
  Amount: z.string().min(1).max(16),
});

const UPSNegotiatedChargesSchema = z.object({
  RateModifier: z.array(UPSRateModifierSchema).optional(),
  ItemizedCharges: z.array(UPSItemizedChargeSchema).optional(),
});

const UPSRatedPackageSchema = z.object({
  /** Only returned when subversion >= 1701 */
  BaseServiceCharge: UPSMonetaryValueSchema.optional(),
  TransportationCharges: UPSMonetaryValueSchema.optional(),
  ServiceOptionsCharges: UPSMonetaryValueSchema.optional(),
  TotalCharges: UPSMonetaryValueSchema.optional(),
  Weight: z.string().optional(),
  BillingWeight: UPSBillingWeightSchema.optional(),
  /** Only returned when subversion >= 1607 */
  ItemizedCharges: z.array(UPSItemizedChargeSchema).optional(),
  /** Only returned when subversion >= 1607 and negotiated rates apply */
  NegotiatedCharges: UPSNegotiatedChargesSchema.optional(),
  /** Only returned if SimpleRate was present in the request */
  SimpleRate: z
    .object({
      /**
       * - "XS" = Extra Small
       * - "S"  = Small
       * - "M"  = Medium
       * - "L"  = Large
       * - "XL" = Extra Large
       */
      Code: z.enum(["XS", "S", "M", "L", "XL"]),
    })
    .optional(),
  /** Applies only if SubVersion >= 2205 */
  RateModifier: z.array(UPSRateModifierSchema).optional(),
});

const UPSNegotiatedRateChargesSchema = z.object({
  BaseServiceCharge: z.array(UPSMonetaryValueSchema).optional(),
  RateModifier: z.array(UPSRateModifierSchema).optional(),
  ItemizedCharges: z.array(UPSItemizedChargeSchema).optional(),
  TaxCharges: z
    .array(z.object({ Type: z.string(), MonetaryValue: z.string() }))
    .optional(),
  TotalCharge: UPSMonetaryValueSchema,
  TotalChargesWithTaxes: UPSMonetaryValueSchema.optional(),
});

export const UPSRatedShipmentSchema = z.object({
  Service: z.object({
    /** 1–3 char UPS service code */
    Code: z.string().min(1).max(3),
    Description: z.string().min(1).max(35).optional(),
  }),
  /**
   * Rate chart type.
   * US 48 / AK / HI: "1" = Daily, "3" = Standard List, "4" = Retail
   * Other origins:   "1" = Rates, "5" = Regional, "6" = General List
   */
  RateChart: z.string().length(1).optional(),
  /** Only returned when subversion >= 2409 */
  Zone: z.string().min(1).max(4).optional(),
  RatedShipmentAlert: z.array(UPSAlertSchema).optional(),
  /**
   * Only returned when RatingMethodRequestedIndicator is present.
   * "01" = Shipment level, "02" = Package level
   */
  BillableWeightCalculationMethod: z.string().length(2).optional(),
  /** "01" = Shipment level, "02" = Package level */
  RatingMethod: z.string().length(2).optional(),
  BillingWeight: UPSBillingWeightSchema,
  TransportationCharges: UPSMonetaryValueSchema,
  /** Only returned when subversion >= 1701 */
  BaseServiceCharge: UPSMonetaryValueSchema.optional(),
  /** Only returned when subversion >= 1601 */
  ItemizedCharges: z.array(UPSItemizedChargeSchema).optional(),
  ServiceOptionsCharges: UPSMonetaryValueSchema,
  /** Only returned when TaxInformationIndicator is present and negotiated rates don't apply */
  TaxCharges: z
    .array(
      z.object({
        Type: z.string().min(1).max(9),
        MonetaryValue: z.string().min(1).max(19),
      }),
    )
    .optional(),
  TotalCharges: UPSMonetaryValueSchema,
  TotalChargesWithTaxes: UPSMonetaryValueSchema.optional(),
  /** Only returned when negotiated rates apply */
  NegotiatedRateCharges: UPSNegotiatedRateChargesSchema.optional(),
  /** Array — one entry per package. >= v2403 always an array. */
  RatedPackage: z.array(UPSRatedPackageSchema),
});

export const UPSRateResponseSchema = z.object({
  RateResponse: z.object({
    Response: z.object({
      ResponseStatus: z.object({
        /** "1" = Success */
        Code: z.string().length(1),
        /** "Success" for a valid request */
        Description: z.string().min(1).max(35),
      }),
      /** Zero or more warnings. >= v2403 always an array. */
      Alert: z.array(UPSAlertSchema).optional(),
      TransactionReference: z
        .object({ CustomerContext: z.string().min(1).max(512) })
        .optional(),
    }),
    /** One or more rated shipments. >= v2409 always an array. */
    RatedShipment: z.array(UPSRatedShipmentSchema),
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
