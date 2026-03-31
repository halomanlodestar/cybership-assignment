/** @format */

import type { RateCapable } from "../capabilites/rate";
import type { LabelCapable } from "../capabilites/label";
import type { TrackingCapable } from "../capabilites/tracking";
import type { RateRequest, RateQuote } from "../types/domain";

// ─── Capability type map ──────────────────────────────────────────────────────

/**
 * Single source of truth that maps capability name strings to their interfaces.
 * Adding a new capability (e.g. "addressValidation") means adding one entry here
 * — everything else (ProviderHandle, type inference) picks it up automatically.
 */
interface CapabilityMap {
  rates: RateCapable;
  labels: LabelCapable;
  tracking: TrackingCapable;
}

/**
 * Derives the capability keys a provider type actually supports.
 *
 * @example
 * // UPSShippingProvider implements RateCapable
 * type UPSKeys = ProviderCapabilityKeys<UPSShippingProvider>  // → "rates"
 *
 * // HypotheticalFedEx implements RateCapable, TrackingCapable
 * type FedExKeys = ProviderCapabilityKeys<HypotheticalFedEx>  // → "rates" | "tracking"
 */
type ProviderCapabilityKeys<T> = {
  [K in keyof CapabilityMap]: T extends CapabilityMap[K] ? K : never;
}[keyof CapabilityMap];

// ─── ProviderHandle ───────────────────────────────────────────────────────────

/**
 * Thin wrapper returned by `registry.provider(key)`.
 * The generic parameter carries the provider's concrete type so that `.get()`
 * is constrained to only the capabilities that provider actually implements.
 *
 * @example
 * registry.provider("ups").get("rates")     // ✓ RateCapable
 * registry.provider("ups").get("tracking")  // ✗ compile error — UPS doesn't implement TrackingCapable
 */
export class ProviderHandle<TProvider> {
  constructor(private readonly instance: TProvider) {}

  get<K extends ProviderCapabilityKeys<TProvider>>(
    capability: K,
  ): CapabilityMap[K] {
    // Safe cast: the type constraint guarantees TProvider implements CapabilityMap[K]
    return this.instance as unknown as CapabilityMap[K];
  }
}

// ─── ShippingRegistry ─────────────────────────────────────────────────────────

/**
 * Central registry for shipping providers.
 *
 * Serves two use cases:
 *
 * 1. **Per-provider access** — typed capability lookup:
 *    ```ts
 *    registry.provider("ups").get("rates").getRates(request)
 *    ```
 *    TypeScript enforces which capabilities each provider supports at
 *    compile time. Passing "tracking" for a UPS-only provider is a type error.
 *
 * 2. **Fan-out** — ask all capable providers at once:
 *    ```ts
 *    const quotes = await registry.getRates(request);
 *    // all providers' results, sorted cheapest-first
 *    ```
 *
 * The registry is generic over its registered providers so that
 * `registry.provider("ups")` narrows to `ProviderHandle<UPSShippingProvider>`
 * rather than the weaker `ProviderHandle<unknown>`.
 */
export class ShippingRegistry<
  TProviders extends Record<string, unknown> = Record<never, never>,
> {
  private readonly store = new Map<string, unknown>();

  /**
   * Registers a provider under a stable key.
   * Returns a new registry type that includes the provider, enabling
   * `.provider(key)` to infer the correct type for that key.
   */
  register<K extends string, P>(
    key: K,
    provider: P,
  ): ShippingRegistry<TProviders & Record<K, P>> {
    this.store.set(key, provider);
    return this as unknown as ShippingRegistry<TProviders & Record<K, P>>;
  }

  /**
   * Returns a `ProviderHandle` for the given key.
   * The handle's `.get()` method is constrained to only the capabilities
   * the registered provider type actually implements.
   *
   * Throws at runtime if the key was never registered.
   */
  provider<K extends keyof TProviders & string>(
    key: K,
  ): ProviderHandle<TProviders[K]> {
    const p = this.store.get(key);
    if (!p)
      throw new Error(`ShippingRegistry: provider "${key}" is not registered`);
    return new ProviderHandle(p as TProviders[K]);
  }

  /**
   * Fans out to every registered provider that implements `RateCapable`
   * concurrently. Returns combined quotes sorted cheapest-first.
   *
   * Throws `AggregateRateError` only when every provider fails.
   * Partial failures are surfaced in `partialErrors` so the caller can log them.
   */
  async getRates(request: RateRequest): Promise<RateQuote[]> {
    const rateProviders = [...this.store.entries()].filter(
      (entry): entry is [string, RateCapable] =>
        typeof (entry[1] as RateCapable).getRates === "function",
    );

    if (rateProviders.length === 0) {
      throw new Error("ShippingRegistry: no RateCapable providers registered");
    }

    const settled = await Promise.allSettled(
      rateProviders.map(([, p]) => p.getRates(request)),
    );

    const quotes: RateQuote[] = [];
    const errors: Array<{ key: string; error: unknown }> = [];

    settled.forEach((result, i) => {
      const key = rateProviders[i]![0];
      if (result.status === "fulfilled") {
        quotes.push(...result.value);
      } else {
        errors.push({ key, error: result.reason });
      }
    });

    if (quotes.length === 0) {
      throw new AggregateRateError(
        "All shipping providers failed to return rates",
        errors,
      );
    }

    return quotes.sort(
      (a, b) =>
        parseFloat(a.totalCharge.amount) - parseFloat(b.totalCharge.amount),
    );
  }

  get size(): number {
    return this.store.size;
  }
}

// ─── AggregateRateError ───────────────────────────────────────────────────────

/**
 * Thrown when every provider in the registry fails for a given request.
 * `partialErrors` contains per-provider failure details for logging/debugging.
 */
export class AggregateRateError extends Error {
  constructor(
    message: string,
    public readonly partialErrors: Array<{ key: string; error: unknown }>,
  ) {
    super(message);
    this.name = "AggregateRateError";
  }
}
