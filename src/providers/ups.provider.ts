/** @format */

import type { RateCapable } from "../capabilites/rate";
import type { OAuthClient } from "../clients/oauth";
import type { RateRequest, RateQuote } from "../types/domain";

export class UPSShippingProvider implements RateCapable {
  constructor(private readonly authClient: OAuthClient) {}

  async getRate(request: RateRequest): Promise<RateQuote[]> {
    throw new Error("Not implemented");
  }
}
