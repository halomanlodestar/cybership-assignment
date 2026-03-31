/** @format */

export interface Address {
  name: string;
  addressLines: string[];
  city: string;
  stateProvinceCode: string;
  postalCode: string;
  countryCode: string;
}

export interface Dimensions {
  length: number;
  width: number;
  height: number;
  unit: "IN" | "CM";
}

export interface Weight {
  value: number;
  unit: "LBS" | "KGS";
}

export interface Package {
  dimensions: Dimensions;
  weight: Weight;
}

export interface RateRequest {
  shipper: Address;
  shipTo: Address;
  shipFrom: Address;
  /** Carrier-specific service code e.g. "03" for UPS Ground. Omit for rate shopping all services. */
  serviceCode?: string;
  package: Package;
  /** Account number used for billing */
  accountNumber: string;
}

export interface RateQuote {
  provider: string;
  serviceCode: string;
  serviceDescription: string;
  totalCharge: {
    amount: string;
    currency: string;
  };
  billingWeight: {
    value: string;
    unit: string;
  };
  /** Breakdown of individual charges if available */
  itemizedCharges: Array<{
    code: string;
    amount: string;
    currency: string;
    subType?: string;
  }>;
  alerts: Array<{
    code: string;
    description: string;
  }>;
}
