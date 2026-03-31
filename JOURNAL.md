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

There will be trade-offs with each approach:

- Approach 1: simple, but lies to the type system
- Approach 2: type honest, but the caller now needs to know upfront which capability they want, which pushes complexity to the factory/registry layer

Approach 2 is more type-safe and extensible, but it requires the caller to know which features they need upfront. This can be mitigated by using a factory or registry pattern to abstract away the instantiation of the providers.
