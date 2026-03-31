/** @format */

import type { RateCapable } from "../../capabilites/rate";
import type { OAuthClient } from "../../clients/auth/oauth";
import { UPSHttpClient } from "../../clients/providers/ups.http";
import type { RateRequest, RateQuote } from "../../types/domain";
import { UPSRateResponseSchema } from "../../types/providers/ups.types";
import { ProviderError } from "../../errors/shipping";
import { toUPSRateRequest, fromUPSRateResponse } from "./ups.transformer";

const RATE_PATH = "/rating/v2403/Rate";

export class UPSShippingProvider implements RateCapable {
  private readonly http: UPSHttpClient;

  constructor(auth: OAuthClient, baseUrl: string) {
    this.http = new UPSHttpClient(auth, baseUrl);
  }

  async getRate(request: RateRequest): Promise<RateQuote[]> {
    const body = toUPSRateRequest(request);
    const raw = await this.http.post<unknown>(RATE_PATH, body);

    const parsed = UPSRateResponseSchema.safeParse(raw);

    if (!parsed.success) {
      throw new ProviderError("UPS: unexpected response shape", "UPS", 200, []);
    }

    return fromUPSRateResponse(parsed.data);
  }
}
