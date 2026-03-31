<!-- @format -->

# Alternatives - How did the current implementation come to be? What other approaches were considered? Why were they rejected?

Reading the document, I first checked what these various names such as `UPS` and `FedEx` meant. I found out that they are shipping companies, and that they have APIs that allow you to track packages.

Then I began my research on their APIs. I found that there might be cases that some providers might not have the same features as others. So now I am dealing with a 2D extensibility problem. And I am just required to make the Rating feature for UPS, but I want to make sure that the design is extensible enough to add the other features and providers in the future.

```
             UPS    FedEx   USPS   DHL
Rating        ✓
Label
Tracking
Address Val
```

There are few ways that came to my mind to architect this system.

## 1. Single Interface Pattern

```ts
interface ShippingProvider {
  ratePackage(packageDetails: PackageDetails): number;
  createLabel(packageDetails: PackageDetails): Label;
  trackPackage(trackingNumber: string): TrackingInfo;
  validateAddress(address: Address): boolean;
}

class UPSProvider implements ShippingProvider {
  ratePackage(packageDetails: PackageDetails): number {
    // UPS specific implementation
  }
  createLabel(packageDetails: PackageDetails): Label {
    // UPS specific implementation
  }
  trackPackage(trackingNumber: string): TrackingInfo {
    throw new NotImplementedError("UPS does not support package tracking");
  }
  validateAddress(address: Address): boolean {
    throw new NotImplementedError("UPS does not support address validation");
  }
}

class FedExProvider implements ShippingProvider {
  ratePackage(packageDetails: PackageDetails): number {
    // FedEx specific implementation
  }
  createLabel(packageDetails: PackageDetails): Label {
    // FedEx specific implementation
  }
  trackPackage(trackingNumber: string): TrackingInfo {
    // FedEx specific implementation
  }
  validateAddress(address: Address): boolean {
    throw new NotImplementedError("FedEx does not support address validation");
  }
}

// Usage
const upsProvider = new UPSProvider();
const fedExProvider = new FedExProvider();

const upsRate = upsProvider.trackPackage(somePackageDetails); // this one will throw an error at runtime, so it simply doesnt exist, just a placeholder
const fedExRate = fedExProvider.trackPackage(somePackageDetails); // this one will work just fine
```

## 2. Separate Interfaces for Each Feature

```ts
interface RatingProvider {
  ratePackage(packageDetails: PackageDetails): number;
}

interface LabelProvider {
  createLabel(packageDetails: PackageDetails): Label;
}

interface TrackingProvider {
  trackPackage(trackingNumber: string): TrackingInfo;
}

interface AddressValidationProvider {
  validateAddress(address: Address): boolean;
}

class UPSRatingProvider implements RatingProvider, LabelProvider {
  ratePackage(packageDetails: PackageDetails): number {
    // UPS specific implementation
  }

  createLabel(packageDetails: PackageDetails): Label {
    // UPS specific implementation
  }
}

class FedExRatingProvider
  implements RatingProvider, LabelProvider, TrackingProvider
{
  ratePackage(packageDetails: PackageDetails): number {
    // FedEx specific implementation
  }

  createLabel(packageDetails: PackageDetails): Label {
    // FedEx specific implementation
  }

  trackPackage(trackingNumber: string): TrackingInfo {
    // FedEx specific implementation
  }
}

// Usage
const upsRatingProvider = new UPSRatingProvider();
const fedExRatingProvider = new FedExRatingProvider();

const upsRate = upsRatingProvider.ratePackage(somePackageDetails); // this one will work just fine
const fedExRate = fedExRatingProvider.ratePackage(somePackageDetails); // this one will work just fine
```

### There will be trade-offs with each approach:

- Approach 1: simple, but lies to the type system
- Approach 2: type honest, but the caller now needs to know upfront which capability they want, which pushes complexity to the factory/registry layer

Approach 2 is more type-safe and extensible, but it requires the caller to know which features they need upfront. This can be mitigated by using a factory or registry pattern to abstract away the instantiation of the providers.

## I chose Approach 2

Because it is more type-safe and extensible, and I am willing to push the complexity to the factory/registry layer to achieve that.

A thought just struck my mind, "how will this service be used?", how will this interact with `THE ACTUAL USER`, not the developer. Which is mostly like a scenerio like "Here are 5 different providers, and here are their rates, which one do you want to use?", this is a really important question I'd say, I should've probably asked `YOU, Mr. Kelly` but I took my best guess at it. So now I have to design the system in a way that it can accommodate this kind of interaction.
Few ways to do that:

1. We can have separate provider instances for each feature:

```ts
const upsRatingProvider = new UPSRatingProvider();
const fedExRatingProvider = new FedExRatingProvider();

const upsRate = upsRatingProvider.ratePackage(somePackageDetails);
const fedExRate = fedExRatingProvider.ratePackage(somePackageDetails);
```

2. Or try a registry like pattern

```ts
const rates = registry.provider("ups").get("rating", somePackageDetails);
```

Now the second approach is more flexible and allows for better separation of concerns, but it also adds complexity to the implementation. The first approach is simpler, but it requires the caller to manage multiple provider instances. It's better for more manual control and less dynamic use cases, significantly improving DX.

Whereas, the second approach is better for more dynamic use cases where the features needed might not be known upfront, but it requires a more complex implementation and can lead to runtime errors if not used carefully.

## Validation

Just types won't work in many of these APIs because providers like UPS have strong contraint on string lengths, so we'll have to properly validate each request so that we don't end up with a runtime error from the provider.

Gonna use Zod for that, it's a great library for schema validation and it has great TypeScript support, so we can define our schemas and get type inference for free.

Would've used a better auto API Client generator like Orlav but UPS doesn't provide an OpenAPI spec with validation requriements, so we have to do it manually with Zod.

## Errors are necessary! But lets not over do it

Even though having custom errors for custom flows are really important, but the last thing I want to do is end up with a situation where I have to catch a `UPSRateLimitError` and a `FedExRateLimitError` separately, so I will have a base `ShippingProviderError` that all other errors will extend from, so that the caller can catch them all in one place if they want to.

## Point of Communication

To communicate with providers, it's better to have a single point of communication with each provider, so that we can handle things like authentication, rate limiting, retries, etc. in one place.

Back at Aquanode, we had this similar situation where we had to communicate with 9+ different GPU providers, each provider came with a set of problems exclusive to it. So handle that, we decided to remove all the provide exclusive communication logic from the Provider service, and instead created a central microservice which we called "Mjolnir", acted as a SPOC for all providers, handling all authentication, retries, rate limiting, etc and was effectively a proxy for us. Provider service just called Mjolnir and did whatever deeds were left for it to do, like transforming the request and response and handling more of business logic, but all the provider specific communication logic was handled by Mjolnir.

Making a SPOC microservice is out of scope for this assignment, but we can discuss this in future if I get to work with you.

For now, we'll just create a single HTTP Client for UPS that will handle all communication with UPS, and we can create similar clients for other providers in the future. Or we can try to create a generic HTTP client that can handle communication with any provider, but that might be overkill for now, and we can always refactor later if we need to.

## Validation - 2

There is one key norm I follow for validation.
Everything that goes out of the system and everything that comes into the system should be validated.

But anything that goes between internal modules doesn't have to be validated, because we can guarantee that it's correct by design, and if it's not, then it's a bug that should be fixed, rather than an error that should be handled.

## Testing

Some people do it, most people don't, maybe one of the reason they don't like testing is because they try to jump directly into TDD, which is a great practice, but it can be really hard to get right, especially for complex systems, and it can lead to a lot of frustration and burnout if you don't have the right mindset and experience with it.

And the biggest blunder, writing all tests in one file.

For this assignment, I will write tests after the implementation, but I will try to follow some of the principles of TDD, like writing tests that are focused on the behavior of the system rather than the implementation details, and trying to write tests that are easy to understand and maintain.

For Tests I wanted to use Bun's built in testing framework, but most people don't use Bun, so instead I'll be using Vitest, which is a great testing framework that has a lot of features and is very easy to use, and it has great TypeScript support, so we can write our tests in TypeScript and get type inference for free.

Switching from vitest to bun test is just replacement of literally `vi` with `bun`. But i'll stick with vitest because it's more mature.

## Base Requirements Compelete

After this, I spent a good chunk of my time trying to implement the registry pattern, but I realized that it's not really necessary for the base requirements, and it adds a lot of complexity to the implementation, so I decided to just go with the first approach for now,
since registry approach will take wayyy more time. For experimental registry implementation, refer to `experimental-registry-mode.ts` file.
