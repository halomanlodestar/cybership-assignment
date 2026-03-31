/** @format */

// ─── Shared ───────────────────────────────────────────────────────────────────

interface UPSMonetaryValue {
  CurrencyCode: string;
  MonetaryValue: string;
}

interface UPSUnitOfMeasurement {
  Code: string;
  Description: string;
}

interface UPSAddress {
  AddressLine: string[];
  City: string;
  StateProvinceCode: string;
  PostalCode: string;
  CountryCode: string;
}

interface UPSCodeDescription {
  /**
   * The code for the UPS Service associated with the shipment.
   * 
   * NOTE: For a complete listing of values, refer to Service Codes in the Appendix
   *
   * Valid domestic values:
   *
   * 01 = Next Day Air
   *
   * 02 = 2nd Day Air
   *
   * 03 = Ground
   *
   * 12 = 3 Day Select
   *
   * 13 = Next Day Air Saver
   *
   * 14 = UPS Next Day Air Early
   *
   * 59 = 2nd Day Air A.M.

   * 75 = UPS Heavy Goods
   *
   * Valid international values:
   *
   * 07 = Worldwide Express
   * 
   * 08 = Worldwide Expedited
   * 
   * 11= Standard
   * 
   * 54 = Worldwide Express Plus
   * 
   * 65 = Saver
   * 
   * 96 = UPS Worldwide Express Freight
   * 
   * 71 = UPS Worldwide Express Freight Midday
   */
  Code: string;
  Description: string;
}

// ─── Rate Request ─────────────────────────────────────────────────────────────

interface UPSTransactionReference {
  CustomerContext: string;
  TransactionIdentifier: string;
}

export interface UPSRequest {
  TransactionReference: UPSTransactionReference;
}

interface UPSShipper {
  Name: string;
  ShipperNumber: string;
  Address: UPSAddress;
}

interface UPSShipTo {
  Name: string;
  Address: UPSAddress;
}

interface UPSShipFrom {
  Name: string;
  Address: UPSAddress;
}

interface UPSBillShipper {
  AccountNumber: string;
}

interface UPSShipmentCharge {
  Type: string;
  BillShipper: UPSBillShipper;
}

interface UPSPaymentDetails {
  ShipmentCharge: UPSShipmentCharge;
}

interface UPSSimpleRate {
  Description: string;
  Code: string;
}

interface UPSDimensions {
  UnitOfMeasurement: UPSUnitOfMeasurement;
  Length: string;
  Width: string;
  Height: string;
}

interface UPSPackageWeight {
  UnitOfMeasurement: UPSUnitOfMeasurement;
  Weight: string;
}

interface UPSPackage {
  SimpleRate: UPSSimpleRate;
  PackagingType: UPSCodeDescription;
  Dimensions: UPSDimensions;
  PackageWeight: UPSPackageWeight;
}

export interface UPSShipment {
  Shipper: UPSShipper;
  ShipTo: UPSShipTo;
  ShipFrom: UPSShipFrom;
  PaymentDetails: UPSPaymentDetails;
  Service: UPSCodeDescription;
  NumOfPieces: string;
  Package: UPSPackage;
}

interface SimpleRateRequest {
  RateRequest: {
    Request: UPSRequest;
    Shipment: UPSShipment;
  };
}

// ─── Rate Response ────────────────────────────────────────────────────────────

interface UPSBillingWeight {
  UnitOfMeasurement: UPSUnitOfMeasurement;
  Weight: string;
}

interface UPSItemizedCharge {
  Code: string;
  CurrencyCode: string;
  MonetaryValue: string;
  SubType?: string;
}

interface UPSRatedPackage {
  BaseServiceCharge: UPSMonetaryValue;
  BillingWeight: UPSBillingWeight;
  ItemizedCharges: UPSItemizedCharge[];
  ServiceOptionsCharges: UPSMonetaryValue;
  TotalCharges: UPSMonetaryValue;
  TransportationCharges: UPSMonetaryValue;
  Weight: string;
}

export interface UPSRatedShipment {
  BaseServiceCharge: UPSMonetaryValue;
  BillingWeight: UPSBillingWeight;
  RatedPackage: UPSRatedPackage;
  RatedShipmentAlert: UPSCodeDescription[];
  Service: UPSCodeDescription;
  ServiceOptionsCharges: UPSMonetaryValue;
  TotalCharges: UPSMonetaryValue;
  TransportationCharges: UPSMonetaryValue;
}

interface UPSResponseStatus {
  Code: string;
  Description: string;
}

export interface UPSRateResponseInner {
  Alert: UPSCodeDescription[];
  ResponseStatus: UPSResponseStatus;
  TransactionReference: UPSTransactionReference;
}
