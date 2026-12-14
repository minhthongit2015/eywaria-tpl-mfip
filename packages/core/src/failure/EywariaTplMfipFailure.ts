import type { EywariaTplMfipErrorCode } from './EYWARIA_TPL_MFIP_ERROR_CODE';

/**
 * What the runtime throws when it refuses a face's request.
 *
 * It carries LiteRPC's operator-facing contract structurally (`operatorMessage`, `operatorCode`,
 * `retryable`), so the control endpoint forwards its sentence and its code to the face - a plain
 * `Error` would arrive as "RPC request failed", which tells the person nothing. Only a sentence
 * written for the person goes into it; whatever caused the refusal stays on this side as `cause`.
 */
export class EywariaTplMfipFailure extends Error {
  readonly code: EywariaTplMfipErrorCode;
  readonly retryable = false;
  readonly operatorMessage: string;
  readonly operatorCode: EywariaTplMfipErrorCode;

  constructor(
    code: EywariaTplMfipErrorCode,
    message: string,
    options: { readonly cause?: unknown } = {},
  ) {
    super(message, ...(options.cause === undefined ? [] : [{ cause: options.cause }]));
    this.name = 'EywariaTplMfipFailure';
    this.code = code;
    this.operatorMessage = message;
    this.operatorCode = code;
  }
}
