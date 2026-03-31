/** @format */

import type { RateRequest, RateQuote } from "../types/domain";

/**
 * Implemented by any provider that supports rate shopping.
 * Usage: `provider.getRate(request)`
 */
export interface RateCapable {
  getRates(request: RateRequest): Promise<RateQuote[]>;
}
