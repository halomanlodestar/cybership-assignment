/** @format */

import type { RateCapable } from "../capabilites/rate";
import type { RateRequest, RateQuote } from "../types/domain";

export class UPSShippingProvider implements RateCapable {
  async getRate(request: RateRequest): Promise<RateQuote[]> {
    throw new Error("Not implemented");
  }
}
