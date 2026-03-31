/** @format */

/**
 * ups.transformer.test.ts
 *
 * Pure unit tests for the two transformer functions.
 * No HTTP, no auth, no mocks — just function input → expected output.
 *
 */

import { describe, it, expect } from "vitest";
import {
  toUPSRateRequest,
  fromUPSRateResponse,
} from "../providers/ups/ups.transformer";
import {
  validRateRequest,
  upsRateResponse,
  upsRateResponseNegotiated,
} from "./fixtures";

describe("toUPSRateRequest()", () => {
  it("maps all domain fields into the UPS request envelope", () => {
    const result = toUPSRateRequest(validRateRequest);
    const shipment = result.RateRequest.Shipment;

    expect(shipment.Shipper.Name).toBe("Acme Corp");
    expect(shipment.Shipper.ShipperNumber).toBe("A12345");
    expect(shipment.Shipper.Address.PostalCode).toBe("30301");
    expect(shipment.Shipper.Address.CountryCode).toBe("US");

    expect(shipment.ShipTo.Name).toBe("Bob Smith");
    expect(shipment.ShipTo.Address.PostalCode).toBe("90001");

    expect(shipment.ShipFrom.Name).toBe("Acme Warehouse");

    expect(shipment.Service.Code).toBe("03");

    expect(shipment.Package[0]?.PackageWeight.Weight).toBe("5");
    expect(shipment.Package[0]?.PackageWeight.UnitOfMeasurement.Code).toBe(
      "LBS",
    );
    expect(shipment.Package[0]?.Dimensions?.Length).toBe("12");
    expect(shipment.Package[0]?.Dimensions?.Width).toBe("10");
    expect(shipment.Package[0]?.Dimensions?.Height).toBe("8");
    expect(shipment.Package[0]?.Dimensions?.UnitOfMeasurement.Code).toBe("IN");
  });

  it("bills transportation charges to the shipper account", () => {
    const result = toUPSRateRequest(validRateRequest);
    const charge = result.RateRequest.Shipment.PaymentDetails.ShipmentCharge;

    expect(charge.Type).toBe("01");
    expect(charge.BillShipper.AccountNumber).toBe("A12345");
  });

  it("defaults to service code '03' (UPS Ground) when serviceCode is omitted", () => {
    const { serviceCode: _omitted, ...withoutServiceCode } = validRateRequest;
    const result = toUPSRateRequest(
      withoutServiceCode as typeof validRateRequest,
    );

    expect(result.RateRequest.Shipment.Service.Code).toBe("03");
  });

  it("truncates addressLines to a maximum of 3", () => {
    const request = {
      ...validRateRequest,
      shipper: {
        ...validRateRequest.shipper,
        addressLines: ["Line 1", "Line 2", "Line 3", "Line 4 (overflow)"],
      },
    };

    const result = toUPSRateRequest(request);
    expect(
      result.RateRequest.Shipment.Shipper.Address.AddressLine,
    ).toHaveLength(3);
  });
});

describe("fromUPSRateResponse()", () => {
  it("returns one RateQuote per RatedShipment", () => {
    const quotes = fromUPSRateResponse(upsRateResponse);
    expect(quotes).toHaveLength(1);
  });

  it("maps published charges and billing weight correctly", () => {
    const [quote] = fromUPSRateResponse(upsRateResponse);

    expect(quote?.provider).toBe("UPS");
    expect(quote?.serviceCode).toBe("03");
    expect(quote?.serviceDescription).toBe("UPS Ground");
    expect(quote?.totalCharge).toEqual({ amount: "12.50", currency: "USD" });
    expect(quote?.billingWeight).toEqual({ value: "5.0", unit: "LBS" });
  });

  it("surfaces RatedShipmentAlert entries as alerts[]", () => {
    const [quote] = fromUPSRateResponse(upsRateResponse);
    expect(quote?.alerts).toHaveLength(1);
    expect(quote?.alerts[0]?.code).toBe("110971");
  });

  it("prefers NegotiatedRateCharges.TotalCharge over published TotalCharges", () => {
    const [quote] = fromUPSRateResponse(upsRateResponseNegotiated);
    // Published rate is 12.50; negotiated is 9.87 — negotiated must win.
    expect(quote?.totalCharge).toEqual({ amount: "9.87", currency: "USD" });
  });

  it("maps negotiated itemized charges", () => {
    const [quote] = fromUPSRateResponse(upsRateResponseNegotiated);
    expect(quote?.itemizedCharges).toHaveLength(1);
    expect(quote?.itemizedCharges[0]).toMatchObject({
      code: "375",
      amount: "1.25",
      currency: "USD",
    });
  });
  it("returns one RateQuote per RatedShipment when multiple services are returned", () => {
    const multiServiceResponse: typeof upsRateResponse = {
      RateResponse: {
        ...upsRateResponse.RateResponse,
        RatedShipment: [
          ...upsRateResponse.RateResponse.RatedShipment,
          {
            ...upsRateResponse.RateResponse.RatedShipment[0]!,
            Service: { Code: "02", Description: "UPS 2nd Day Air" },
            TotalCharges: { CurrencyCode: "USD", MonetaryValue: "24.99" },
          },
        ],
      },
    };

    const quotes = fromUPSRateResponse(multiServiceResponse);

    expect(quotes).toHaveLength(2);
    expect(quotes[0]?.serviceCode).toBe("03");
    expect(quotes[1]?.serviceCode).toBe("02");
    expect(quotes[1]?.totalCharge.amount).toBe("24.99");
  });
});
