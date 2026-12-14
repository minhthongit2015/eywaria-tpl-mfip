import {
  EYWARIA_TPL_MFIP_ERROR_CODE,
  type EywariaTplMfipErrorCode,
} from './EYWARIA_TPL_MFIP_ERROR_CODE';

const CODES: ReadonlySet<string> = new Set(Object.values(EYWARIA_TPL_MFIP_ERROR_CODE));

/**
 * The runtime's refusal code behind a caught value, wherever it was caught: in the runtime it is an
 * `EywariaTplMfipFailure`, in a face it is the transport's error carrying the forwarded `code`.
 * `undefined` for anything that is not a refusal of the runtime's - a fault, a dropped socket.
 */
export function eywariaTplMfipErrorCodeOf(error: unknown): EywariaTplMfipErrorCode | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const code = (error as { readonly code?: unknown }).code;
  return typeof code === 'string' && CODES.has(code)
    ? (code as EywariaTplMfipErrorCode)
    : undefined;
}
