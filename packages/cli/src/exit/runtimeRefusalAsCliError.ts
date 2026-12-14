import { CliError } from '@eywaria-libs/cli-kit';
import { eywariaTplMfipErrorCodeOf } from '@eywaria-tpl-mfip/core';
import { EYWARIA_TPL_MFIP_EXIT_CODE } from './EYWARIA_TPL_MFIP_EXIT_CODE';

/**
 * A refusal of the runtime's (`EywariaTplMfipFailure` on its side), as an expected failure of the
 * command that met it: its sentence on stderr, exit `REFUSED`, `{ error, exitCode }` under
 * `--json` - never the stack cli-kit prints for a fault. Given to the CLI once (`expectedError`),
 * so every command that reaches the runtime answers a refusal the same way.
 */
export function runtimeRefusalAsCliError(error: unknown): CliError | undefined {
  return eywariaTplMfipErrorCodeOf(error) !== undefined && error instanceof Error
    ? new CliError(EYWARIA_TPL_MFIP_EXIT_CODE.REFUSED, error.message)
    : undefined;
}
