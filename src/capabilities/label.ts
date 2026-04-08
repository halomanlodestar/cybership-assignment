/** @format */

/**
 * Implemented by any provider that supports label creation.
 * The `_labelCapable` brand prevents empty-interface false positives — a class
 * must explicitly declare this property to satisfy the interface.
 */
export interface LabelCapable {
  readonly _labelCapable: true;
  // createLabel(request: LabelRequest): Promise<Label>;
}
