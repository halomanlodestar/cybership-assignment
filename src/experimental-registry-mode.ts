/** @format */
/** @format */

import { UPSShippingProvider } from "./providers/ups/ups.provider";
import "./config/env";
import { OAuthClient } from "./clients/auth/oauth";
import { env } from "./config/env";
import { ShipmentProviders } from "./types/providers";
import { ShippingRegistry } from "./registry/shipping.registry";

function main() {
  const authClient = new OAuthClient({
    clientId: env.providers.ups.clientId,
    clientSecret: env.providers.ups.clientSecret,
    authUrl: env.providers.ups.authUrl,
    provider: ShipmentProviders.UPS,
  });

  const baseURL = env.providers.ups.baseUrl;

  const provider = new UPSShippingProvider(authClient, baseURL);

  // Below is a demonstration of how the ShippingRegistry and provider capabilities work together.
  // This is not complete and is just a demonstration of how i would've crafted it with enought time.
  // A type-safe registry
  // You can try messing around with it by changing the provider key,
  // or the capability you want to get from the provider and see how it fails at compile time or runtime depending on the error.
  const registry = new ShippingRegistry().register("ups", provider);

  registry
    .provider("ups")
    .get("rates")
    .getRates({
      accountNumber: "12345",
      package: {
        dimensions: {
          height: 10,
          length: 10,
          width: 10,
          unit: "IN",
        },
        weight: {
          unit: "LBS",
          value: 5,
        },
      },
      shipper: {
        addressLines: ["123 Main St"],
        city: "Atlanta",
        countryCode: "US",
        name: "Shipper Name",
        postalCode: "30301",
        stateProvinceCode: "GA",
      },
      shipTo: {
        addressLines: ["456 Elm St"],
        city: "New York",
        countryCode: "US",
        name: "Receiver Name",
        postalCode: "10001",
        stateProvinceCode: "NY",
      },
      shipFrom: {
        addressLines: ["123 Main St"],
        city: "Atlanta",
        countryCode: "US",
        name: "Shipper Name",
        postalCode: "30301",
        stateProvinceCode: "GA",
      },
    });
}

main();
