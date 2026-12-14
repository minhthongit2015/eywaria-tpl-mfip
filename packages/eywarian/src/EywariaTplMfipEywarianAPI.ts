import { materializeAPI } from '@eywaria/eywaria-core/communication/api';
import type { RuntimeState, EywariaTplMfipControl } from '@eywaria-tpl-mfip/core';

/**
 * What this app offers the rest of the Eywaria ecosystem through `eywarian.api`: the runtime's
 * state, under a `runtime` branch so the contract grows by module instead of flattening every
 * capability onto one object. A capability another eywarian should call is added here, backed by
 * the runtime's control.
 */
export interface EywariaTplMfipEywarianAPI {
  runtime: {
    status(): Promise<RuntimeState>;
  };
}

/*
  materializeAPI, not APIProxy.wrap: this definition is registered across LiteRPC, whose walk reads
  a value's own enumerable properties only. Methods on a prototype
  arrive as nothing - the app registers, resolves and offers nothing, with nothing reporting it.
  See `eywaria/technical-docs/architecture/live-objects-over-literpc.md`.
*/
export function createEywariaTplMfipEywarianAPI(
  control: Pick<EywariaTplMfipControl, 'status'>,
): EywariaTplMfipEywarianAPI {
  return materializeAPI<EywariaTplMfipEywarianAPI>({
    runtime: {
      status: () => control.status(),
    },
  });
}
