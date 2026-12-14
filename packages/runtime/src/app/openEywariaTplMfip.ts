import { APP_INFO } from '@eywaria-tpl-mfip/core';
import { assembleEywariaTplMfip } from './assembleEywariaTplMfip';
import type { EywariaTplMfip } from './EywariaTplMfip';
import type { EywariaTplMfipOptions } from './EywariaTplMfipOptions';

const servesNoFace = (): never => {
  throw new Error('this runtime serves no face - `start --view browser` prints a link');
};

/**
 * Opens the runtime in this process for one command: its settings, toolchains and control, called
 * directly - no socket, no token, nothing written to say it runs. Its services do not start, so
 * it never connects to Eywaria (`eywaria.status` reads `idle`); what needs them runs `start`. A
 * setting it writes reaches every other running face through the settings file each of them
 * watches.
 */
export async function openEywariaTplMfip(
  options: EywariaTplMfipOptions = {},
): Promise<EywariaTplMfip> {
  const app = assembleEywariaTplMfip(
    options,
    (startedAt) => ({ appId: APP_INFO.id, version: APP_INFO.version, pid: process.pid, startedAt }),
    servesNoFace,
  );
  return {
    control: app.control,
    endpoint: undefined,
    browserLink: servesNoFace,
    stopped: app.stopped,
    stop: app.stop,
  };
}
