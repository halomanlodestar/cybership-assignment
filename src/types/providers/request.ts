/** @format */

import type { UPSRequest, UPSShipment } from "./ups.types";

export type ProviderRatesRequest<T> = T extends "UPS"
  ? UPSProviderRateRequest
  : never;

interface UPSProviderRateRequest {
  RateRequest: {
    Request: UPSRequest;
    Shipment: UPSShipment;
  };
}
