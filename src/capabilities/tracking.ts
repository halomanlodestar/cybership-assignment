/** @format */

/**
 * Implemented by any provider that supports package tracking.
 * The `_trackingCapable` brand prevents empty-interface false positives — a class
 * must explicitly declare this property to satisfy the interface.
 */
export interface TrackingCapable {
  readonly _trackingCapable: true;
  // trackPackage(trackingNumber: string): Promise<TrackingInfo>;
}
