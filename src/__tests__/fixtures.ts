/** @format */

/**
 * Shared test fixtures — realistic payloads modelled on UPS API documentation.
 * Keep these in one place so every test file references the same canonical data.
 */
import type { RateRequest } from "../types/domain";
import type { UPSRateResponse } from "../types/providers/ups.types";

// ─── Inbound domain fixture ───────────────────────────────────────────────────

export const validRateRequest: RateRequest = {
  shipper: {
    name: "Acme Corp",
    addressLines: ["1 Shipper Ave"],
    city: "Atlanta",
    stateProvinceCode: "GA",
    postalCode: "30301",
    countryCode: "US",
  },
  shipTo: {
    name: "Bob Smith",
    addressLines: ["123 Main St"],
    city: "Los Angeles",
    stateProvinceCode: "CA",
    postalCode: "90001",
    countryCode: "US",
  },
  shipFrom: {
    name: "Acme Warehouse",
    addressLines: ["1 Shipper Ave"],
    city: "Atlanta",
    stateProvinceCode: "GA",
    postalCode: "30301",
    countryCode: "US",
  },
  serviceCode: "03",
  package: {
    dimensions: { length: 12, width: 10, height: 8, unit: "IN" },
    weight: { value: 5, unit: "LBS" },
  },
  accountNumber: "A12345",
};

// ─── UPS Auth token response ──────────────────────────────────────────────────

export const tokenResponse = {
  access_token: "test-token-xyz",
  expires_in: 14399, // ~4 hours, standard UPS token lifetime
  token_type: "Bearer",
};

// ─── Successful UPS Rate API response ─────────────────────────────────────────
// Modelled directly on the UPS Rate API v2403 documentation sample response.

export const upsRateResponse: UPSRateResponse = {
  RateResponse: {
    Response: {
      ResponseStatus: { Code: "1", Description: "Success" },
    },
    RatedShipment: [
      {
        Service: { Code: "03", Description: "UPS Ground" },
        RateChart: "1",
        RatedShipmentAlert: [
          {
            Code: "110971",
            Description:
              "Your invoice may vary from the displayed reference rates",
          },
        ],
        BillingWeight: {
          UnitOfMeasurement: { Code: "LBS", Description: "Pounds" },
          Weight: "5.0",
        },
        TransportationCharges: { CurrencyCode: "USD", MonetaryValue: "12.50" },
        ServiceOptionsCharges: { CurrencyCode: "USD", MonetaryValue: "0.00" },
        TotalCharges: { CurrencyCode: "USD", MonetaryValue: "12.50" },
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: "USD",
              MonetaryValue: "12.50",
            },
            ServiceOptionsCharges: {
              CurrencyCode: "USD",
              MonetaryValue: "0.00",
            },
            TotalCharges: { CurrencyCode: "USD", MonetaryValue: "12.50" },
            Weight: "5.0",
            BillingWeight: {
              UnitOfMeasurement: { Code: "LBS", Description: "Pounds" },
              Weight: "5.0",
            },
          },
        ],
      },
    ],
  },
};

// Variant with negotiated rates (account-specific pricing)
export const upsRateResponseNegotiated: UPSRateResponse = {
  RateResponse: {
    Response: {
      ResponseStatus: { Code: "1", Description: "Success" },
    },
    RatedShipment: [
      {
        Service: { Code: "03", Description: "UPS Ground" },
        RateChart: "1",
        BillingWeight: {
          UnitOfMeasurement: { Code: "LBS", Description: "Pounds" },
          Weight: "5.0",
        },
        TransportationCharges: { CurrencyCode: "USD", MonetaryValue: "12.50" },
        ServiceOptionsCharges: { CurrencyCode: "USD", MonetaryValue: "0.00" },
        TotalCharges: { CurrencyCode: "USD", MonetaryValue: "12.50" },
        NegotiatedRateCharges: {
          TotalCharge: { CurrencyCode: "USD", MonetaryValue: "9.87" },
          ItemizedCharges: [
            {
              Code: "375",
              Description: "Fuel Surcharge",
              CurrencyCode: "USD",
              MonetaryValue: "1.25",
            },
          ],
        },
        RatedPackage: [
          {
            TotalCharges: { CurrencyCode: "USD", MonetaryValue: "12.50" },
            Weight: "5.0",
            BillingWeight: {
              UnitOfMeasurement: { Code: "LBS", Description: "Pounds" },
              Weight: "5.0",
            },
          },
        ],
      },
    ],
  },
};

// ─── UPS error body (4xx) ─────────────────────────────────────────────────────

export const upsErrorBody = {
  response: {
    errors: [
      {
        code: "111210",
        message:
          "The requested service is unavailable between the selected origin and destination.",
      },
    ],
  },
};
