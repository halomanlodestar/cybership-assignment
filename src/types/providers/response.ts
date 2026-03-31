/** @format */

import type { UPSRateResponse } from "./ups.types";

export type ProviderRateResponse<T> = T extends "UPS" ? UPSRateResponse : never;
