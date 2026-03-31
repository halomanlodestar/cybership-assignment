/** @format */

import type { UPSRateRequest } from "./ups.types";

export type ProviderRatesRequest<T> = T extends "UPS" ? UPSRateRequest : never;
