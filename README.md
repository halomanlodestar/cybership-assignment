<!-- @format -->

# Cybership Assignment

A production-grade UPS shipping rate service in TypeScript. Designed from the ground up to support multiple carriers, multiple capabilities, and the kind of trust issues you develop after working with third-party APIs.

---

## Setup

This repo primarily uses `Bun`.

```bash
bun install
```

or if you prefer npm:

```bash
npm install
```

Copy the environment template and fill in your UPS API credentials:

```bash
cp .env.example .env
```

Required variables:

```
UPS_CLIENT_ID=
UPS_CLIENT_SECRET=
UPS_SHIPPER_NUMBER=
UPS_BASE_URL=https://onlinetools.ups.com
UPS_AUTH_URL=https://onlinetools.ups.com/security/v1/oauth/token
```

## Running Tests

```bash
bun run test         # single run
bun run test:watch   # watch mode
```

or with npm:

```bash
npm test
```

Tests use [Vitest](https://vitest.dev/) and require no running server or real credentials — all network I/O is intercepted.

---

## Project Structure

```
src/
  capabilites/          # Capability interfaces (RateCapable, LabelCapable, TrackingCapable)
  clients/
    auth/oauth.ts       # Generic OAuth 2.0 client_credentials client
    providers/
      ups.http.ts       # UPS-specific HTTP transport (auth, retry, error mapping)
  config/env.ts         # Zod-validated environment config
  errors/shipping.ts    # Structured error hierarchy
  providers/
    ups/
      ups.provider.ts   # UPSShippingProvider — orchestrates the full rate flow
      ups.transformer.ts# Pure domain ↔ UPS API mapping functions
  types/
    domain.ts           # Carrier-agnostic domain types (RateRequest, RateQuote, etc.)
    providers/
      ups.types.ts      # UPS-specific Zod schemas + inferred types
  validation/
    rate-request.ts     # Validates outgoing domain requests
    ups-rate-response.ts# Validates incoming UPS responses
  __tests__/
    fixtures.ts
    oauth.test.ts
    ups.http.test.ts
    ups.transformer.test.ts
    ups-provider.test.ts
```

---

## Design Decisions

### Capability interfaces over a single mega-interface

UPS supports rating and labels. USPS doesn't do labels the same way. DHL does tracking differently. Building one `ShippingProvider` interface that every carrier implements means providers have to throw `NotImplementedError` for things they don't support. Which is lying to the type system.

Instead, capabilities are separate interfaces: `RateCapable`, `LabelCapable`, `TrackingCapable`. A provider declares only what it actually does, and the caller's type constraints become the contract. `UPSShippingProvider implements RateCapable`. Nothing more, nothing less for now.

### One HTTP client per carrier, not a generic one

All calls to UPS go through `UPSHttpClient`. Authentication, 401 retry, error parsing, and header logic are all centralized there. This is intentional: FedEx's error envelope looks nothing like UPS's, and trying to share an HTTP client across carriers would require carrier-specific branches inside a supposedly generic class. Separate clients keep each carrier's quirks isolated.

At a previous job we solved a similar multiple-provider problem with a dedicated proxy microservice ("Mjolnir") that was a single point of contact for 9+ GPU providers. That pattern is out of scope here, but the same principle applies: keep provider-specific communication logic in one place per provider.

### Validate at the system boundary, not between internal modules

Everything leaving the system gets validated. Everything arriving from the carrier gets validated. Nothing in between.

Outgoing requests run through `validateRateRequest` before any HTTP call is made. Incoming UPS responses run through `validateUPSRateResponse` before transformation. If UPS silently changes the shape of their response, we catch it here as a `ProviderError` with a `SCHEMA_MISMATCH` code rather than letting a `Cannot read properties of undefined` surface somewhere inside the transformer.

Internal module-to-module calls are not validated, if an internal boundary is passing wrong data, that's a bug to fix, not an error to handle. Or a better term would be "Exception" to catch.

### Structured errors with a shared base

The last thing a caller should have to do is `catch (UPSRateLimitError | FedExRateLimitError)`. All errors extend `ShippingError`, so a single catch handles the abstract case. But each subtype carries actionable detail:

| Error             | When                                            | Extra data                          |
| ----------------- | ----------------------------------------------- | ----------------------------------- |
| `AuthError`       | OAuth token acquisition failed                  | —                                   |
| `NetworkError`    | No HTTP response (timeout, DNS)                 | —                                   |
| `RateLimitError`  | HTTP 429                                        | —                                   |
| `ValidationError` | Input failed schema check                       | `[{ field, message }]`              |
| `ProviderError`   | Non-2xx from carrier, or schema mismatch on 200 | `httpStatus`, `[{ code, message }]` |

Every error also carries the original `cause` for debugging.

### Token management is invisible to the caller

`OAuthClient` handles caching, expiry (with a 30-second buffer), and refresh. `UPSHttpClient` calls `auth.getToken()` on every request and `auth.forceRefresh()` on 401, then retries once. The provider layer and any code above it never touches a token. A `RateRequest` goes in, `RateQuote[]` comes out. This client based architecture makes it easy to add a new Authentication scheme in the future (e.g., Refresh Token) without changing the provider logic.

### Vitest over Bun's built-in test runner

Bun's native test runner is faster, but the switch to Vitest is a one-line import change (`vi` vs `bun`). Tests using Vitest can be run by anyone with Node, which matters more than shaving milliseconds off CI for a shared codebase.

---

## What I Would Improve Given More Time

**Multi-carrier support.** The capability interfaces and domain types are already carrier-agnostic. What's missing is a proper registry pattern, something like `shippingService.rate(request)` that fans out to all configured providers and returns a unified result. The `ShipmentProviders` enum and the conditional `ProviderRatesRequest<T>` type would need to grow with each new carrier.

**Retry and backoff policy.** The current 401 retry is baked into `UPSHttpClient`. There's no general retry for 5xx responses, no exponential backoff, and no configurable timeout. A carrier-agnostic retry policy with jitter would make the HTTP layer more resilient without duplicating logic per carrier.

**Registry pattern for providers.** Right now, the `main()` function manually instantiates `UPSShippingProvider`. In a real system, I'd implement a `ShippingRegistry` that allows dynamic registration of providers and capabilities. This would enable features like feature flags (e.g., "enable FedEx rates in production") and make it easier to swap out providers without changing application code.

**OpenTelemetry spans.** Each `getRate()` call fans out through multiple I/O hops (token check, HTTP call, response parse). Trace context threaded through those hops would make latency diagnosis significantly easier in production.

**Creating a Centralized Proxy Service.** In a real-world scenario with multiple carriers, I would likely create a separate microservice that acts as a single point of communication to various shipment providers. This "Shipping Proxy" would handle routing requests to the appropriate carrier-specific provider based on the request parameters, and it would also centralize logging, monitoring, authentication, and error handling for all shipping interactions. Basically a microservice version of the `UPSHttpClient`. Exactly why? Read more in the [JOURNAL.md](JOURNAL.md#point-of-communication).

**Try /Shop endpoint if Service Code is absent.** When `serviceCode` is omitted, route to UPS's `/Shop` instead of `/Rate` to return quotes for all available services. The architecture is still capable of muli-quoute responses.

---

## Content Below is Out of Scope for This Assignment, But it's just a mean to communicate without getting on a call.

---

## How did I use AI while making this?

Across the codebase you can see traces of AI involvement in the form of comments and possibly other signs if you've worked with AI enough.

I use AI in extreme boundations with one core principle: AI follows a plan, but the plan is mine, not AI's. I don't "Vibe Code", I do AI assisted coding.
Operating it in multiple phases, ranging from proper planning, making sure the tool gets it and then I define clear checkpoint, after each checkpoint, I review the code against a set of expectations, and making sure that AI MUST NOT DEVIATE FROM THE PLAN. If it does, I stop and correct the course.

So here, for example, in the `UPSHttpClient` I had a clear plan of how to handle authentication and retries. I used AI to generate the initial code, but I had specific checkpoints: after the token acquisition logic, after the retry logic, and after the error handling logic. At each checkpoint, I reviewed the code to ensure it aligned with my plan and made adjustments as needed.

I can explain to you for several minutes how I make sure there is nothing going on in the system, and how I make sure that the AI is just a tool that follows my instructions, not the other way around.

## Decision Log

A full chronological account of alternatives considered and rejected, including why the single-interface pattern was dropped, why a generic HTTP client was skipped, and how the validation boundary was drawn, is in, if you have time, [JOURNAL.md](JOURNAL.md).
