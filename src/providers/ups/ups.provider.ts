/** @format */

import type { RateCapable } from "../../capabilites/rate";
import type { OAuthClient } from "../../clients/auth/oauth";
import { UPSHttpClient } from "../../clients/providers/ups.http";
import type { RateRequest, RateQuote } from "../../types/domain";
import { toUPSRateRequest, fromUPSRateResponse } from "./ups.transformer";
import { validateRateRequest } from "../../validation/rate-request";
import { validateUPSRateResponse } from "../../validation/ups-rate-response";

const RATE_PATH = "/rating/v2403/Rate";

export class UPSShippingProvider implements RateCapable {
  private readonly http: UPSHttpClient;

  constructor(auth: OAuthClient, baseUrl: string) {
    this.http = new UPSHttpClient(auth, baseUrl);
  }

  async getRate(request: RateRequest): Promise<RateQuote[]> {
    const validatedRequest = validateRateRequest(request, "UPS");

    const body = toUPSRateRequest(validatedRequest);

    const raw = await this.http.post<unknown>(RATE_PATH, body);

    const validatedResponse = validateUPSRateResponse(raw);

    return fromUPSRateResponse(validatedResponse);
  }
}
