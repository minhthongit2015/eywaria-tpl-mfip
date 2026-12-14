/**
 * The sentence a refusal carries, for the person to read. The runtime's refusals cross the control
 * socket as errors whose message was written for a person (`EywariaTplMfipFailure`); anything else
 * is shown as it reads.
 */
export function failureMessageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
