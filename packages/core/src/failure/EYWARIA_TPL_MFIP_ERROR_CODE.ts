/**
 * Every refusal the runtime gives a face, by the outcome it names. A face branches on the code and
 * shows the failure's sentence; neither is ever parsed out of the other. An app adds its own codes
 * here, beside these.
 */
export const EYWARIA_TPL_MFIP_ERROR_CODE = Object.freeze({
  /** A settings layer refused the write: the layer is not writable here, or the value is wrong. */
  SETTING_REFUSED: 'EYWARIA_TPL_MFIP_SETTING_REFUSED',
  /** No toolchain of that id is declared by this app. */
  TOOLCHAIN_UNKNOWN: 'EYWARIA_TPL_MFIP_TOOLCHAIN_UNKNOWN',
  /** A toolchain could not be found or installed on this machine; the sentence says why. */
  TOOLCHAIN_FAILED: 'EYWARIA_TPL_MFIP_TOOLCHAIN_FAILED',
  /** A face subscribed to an event the runtime does not announce (it announces `changed` only). */
  EVENT_UNKNOWN: 'EYWARIA_TPL_MFIP_EVENT_UNKNOWN',
} as const);

export type EywariaTplMfipErrorCode =
  (typeof EYWARIA_TPL_MFIP_ERROR_CODE)[keyof typeof EYWARIA_TPL_MFIP_ERROR_CODE];
