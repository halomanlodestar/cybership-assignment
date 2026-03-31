/** @format */

import type { RateRequest, RateQuote } from "../../types/domain";
import type {
  UPSRateRequest,
  UPSRateResponse,
  UPSRatedShipment,
} from "../../types/providers/ups.types";

export function toUPSRateRequest(request: RateRequest): UPSRateRequest {
  const {
    shipper,
    shipTo,
    shipFrom,
    package: pkg,
    accountNumber,
    serviceCode,
  } = request;

  return {
    RateRequest: {
      Request: {},
      Shipment: {
        Shipper: {
          Name: shipper.name,
          ShipperNumber: accountNumber,
          Address: {
            AddressLine: shipper.addressLines.slice(0, 3) as [
              string,
              ...string[],
            ],
            City: shipper.city,
            StateProvinceCode: shipper.stateProvinceCode,
            PostalCode: shipper.postalCode,
            CountryCode: shipper.countryCode,
          },
        },
        ShipTo: {
          Name: shipTo.name,
          Address: {
            AddressLine: shipTo.addressLines.slice(0, 3) as [
              string,
              ...string[],
            ],
            City: shipTo.city,
            StateProvinceCode: shipTo.stateProvinceCode,
            PostalCode: shipTo.postalCode,
            CountryCode: shipTo.countryCode,
          },
        },
        ShipFrom: {
          Name: shipFrom.name,
          Address: {
            AddressLine: shipFrom.addressLines.slice(0, 3) as [
              string,
              ...string[],
            ],
            City: shipFrom.city,
            StateProvinceCode: shipFrom.stateProvinceCode,
            PostalCode: shipFrom.postalCode,
            CountryCode: shipFrom.countryCode,
          },
        },
        PaymentDetails: {
          ShipmentCharge: {
            Type: "01", // For Transportation
            BillShipper: { AccountNumber: accountNumber },
          },
        },
        Service: {
          Code: serviceCode ?? "03", // UPS Ground
          Description: "Ground",
        },
        Package: [
          {
            PackagingType: {
              Code: "02", // Customer-supplied packaging
              Description: "Package",
            },
            Dimensions: {
              UnitOfMeasurement: {
                Code: pkg.dimensions.unit,
                Description:
                  pkg.dimensions.unit === "IN" ? "Inches" : "Centimeters",
              },
              Length: String(pkg.dimensions.length),
              Width: String(pkg.dimensions.width),
              Height: String(pkg.dimensions.height),
            },
            PackageWeight: {
              UnitOfMeasurement: {
                Code: pkg.weight.unit,
                Description: pkg.weight.unit === "LBS" ? "Pounds" : "Kilograms",
              },
              Weight: String(pkg.weight.value),
            },
          },
        ],
      },
    },
  };
}

export function fromUPSRateResponse(response: UPSRateResponse): RateQuote[] {
  return response.RateResponse.RatedShipment.map(toRateQuote);
}

function toRateQuote(shipment: UPSRatedShipment): RateQuote {
  // Negotiated charges are better, but they are't usually available, their existence depends on zone, origin, destination or even shipment size
  const negotiated = shipment.NegotiatedRateCharges;
  const totalCharge = negotiated?.TotalCharge ?? shipment.TotalCharges;

  const itemizedCharges = (
    negotiated?.ItemizedCharges ??
    shipment.ItemizedCharges ?? // It is very unlikely that absent, but they may be absent if Rate API v2403 is used, so this is just for backwards compatibility with the older API version
    []
  ).map((charge) => ({
    code: charge.Code,
    amount: charge.MonetaryValue,
    currency: charge.CurrencyCode,
    ...(charge.SubType ? { subType: charge.SubType } : {}),
  }));

  const alerts = (shipment.RatedShipmentAlert ?? []).map((alert) => ({
    code: alert.Code,
    description: alert.Description,
  }));

  return {
    provider: "UPS",
    serviceCode: shipment.Service.Code,
    serviceDescription: shipment.Service.Description ?? "",
    totalCharge: {
      amount: totalCharge.MonetaryValue,
      currency: totalCharge.CurrencyCode,
    },
    billingWeight: {
      value: shipment.BillingWeight.Weight,
      unit: shipment.BillingWeight.UnitOfMeasurement.Code,
    },
    itemizedCharges,
    alerts,
  };
}
