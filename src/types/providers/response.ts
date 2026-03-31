/** @format */

import type { UPSRatedShipment, UPSRateResponseInner } from "./ups.types";

export type ProviderRateResponse<T> = T extends "UPS"
  ? UPSProviderRateResponse
  : never;

interface UPSProviderRateResponse {
  RateResponse: {
    RatedShipment: UPSRatedShipment;
    Response: UPSRateResponseInner;
  };
}
