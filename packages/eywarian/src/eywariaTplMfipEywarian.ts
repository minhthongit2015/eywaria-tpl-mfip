import { defineEywarian } from '@eywaria/eywarian-core';
import { APP_INFO, type EywariaTplMfipControl } from '@eywaria-tpl-mfip/core';
import {
  createEywariaTplMfipEywarianAPI,
  type EywariaTplMfipEywarianAPI,
} from './EywariaTplMfipEywarianAPI';
import { describeEcosystem } from './ecosystemDemo';
import { setEcosystem } from './eywariaTplMfipEywarianEcosystem';

export type EywariaTplMfipEywarianPrivateFields = Record<string, never>;

/** Called with what the ecosystem looks like once the runtime is registered - proof it is reachable. */
export type EcosystemReport = (summary: string) => void;

/**
 * The runtime as an Eywarian: the contract the Eywaria server drives it through.
 *
 * Built by a function rather than declared as a constant because its api answers from the running
 * runtime's control, which exists only once the runtime has started. The id is the app's own
 * (`APP_INFO.id`) - one id for the folder in the home, the environment prefix and the registration.
 */
export function createEywariaTplMfipEywarianDef(
  control: Pick<EywariaTplMfipControl, 'status'>,
  report: EcosystemReport = () => undefined,
) {
  return defineEywarian<EywariaTplMfipEywarianPrivateFields, EywariaTplMfipEywarianAPI>({
    id: APP_INFO.id,
    info: {
      name: APP_INFO.name,
      description: APP_INFO.description,
    },
    privateFields: {},
    api: createEywariaTplMfipEywarianAPI(control),
    /*
      The client hook, because the runtime registers itself (`connectStandaloneEywarian` in the
      runtime's Eywaria service): the runtime that resolves the entity is the server, across
      LiteRPC, and a context cannot make that trip. `handleActivate(context)` is only for a
      definition the server's own assembly imports.
    */
    async handleClientActivate(eywaria) {
      setEcosystem(eywaria);
      // Delete this line, or keep it: it is the first run's proof the ecosystem is reachable.
      report(await describeEcosystem(eywaria));
    },
    taskHandler: {
      async handle(task) {
        return { type: 'text', data: `${APP_INFO.id} received task: ${task.id}` };
      },
    },
  });
}

export type EywariaTplMfipEywarianDef = ReturnType<typeof createEywariaTplMfipEywarianDef>;
