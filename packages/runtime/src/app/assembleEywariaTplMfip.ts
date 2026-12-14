import {
  ACTIVITY_LEVEL,
  APP_INFO,
  EYWARIA_CONNECTION_STATUS,
  RuntimeStateStoreImpl,
  type RuntimeIdentity,
} from '@eywaria-tpl-mfip/core';
import { createEywariaTplMfipControl } from '../control/createEywariaTplMfipControl';
import { appHome } from '../home/appHome';
import { openEywariaTplMfipSettings } from '../settings/openEywariaTplMfipSettings';
import { EYWARIA_TPL_MFIP_TOOLCHAINS } from '../toolchains/EYWARIA_TPL_MFIP_TOOLCHAINS';
import { ToolchainServiceImpl } from '../toolchains/ToolchainServiceImpl';
import type { AssembledEywariaTplMfip } from './AssembledEywariaTplMfip';
import type { EywariaTplMfipOptions } from './EywariaTplMfipOptions';

/**
 * Builds the runtime's parts in this process: the settings, the state store, the toolchains and
 * the control over them. Nothing runs yet and nothing listens - `openEywariaTplMfip` hands this to a
 * command as it is, and `startEywariaTplMfip` adds the endpoint and the services.
 *
 * The toolchains are surveyed the first time something asks for them, not on open, so a command
 * that only reads a setting never runs a program to find Node.
 */
export function assembleEywariaTplMfip(
  options: EywariaTplMfipOptions,
  identity: (startedAt: string) => RuntimeIdentity,
  browserLink: () => string,
): AssembledEywariaTplMfip {
  const home = options.home ?? appHome();
  const settings = openEywariaTplMfipSettings(home, {
    ...(options.workspaceRoot === undefined ? {} : { workspaceRoot: options.workspaceRoot }),
    ...(options.flags === undefined ? {} : { flags: options.flags }),
    ...(options.env === undefined ? {} : { env: options.env }),
  });
  const startedAt = new Date().toISOString();
  const store = new RuntimeStateStoreImpl(identity(startedAt), {
    status: EYWARIA_CONNECTION_STATUS.IDLE,
    eywarianId: APP_INFO.id,
    since: startedAt,
  });
  const toolchains = new ToolchainServiceImpl({
    store,
    specs: EYWARIA_TPL_MFIP_TOOLCHAINS,
    root: home.ensure('toolchains'),
    preferSystem: settings.current().values.toolchains.preferSystem,
    ...(options.toolchainProvisioner === undefined
      ? {}
      : { provisioner: options.toolchainProvisioner }),
  });

  const steps: (() => Promise<void> | void)[] = [];
  let stopping: Promise<void> | undefined;
  let announceStopped: () => void = () => undefined;
  const stopped = new Promise<void>((resolve) => {
    announceStopped = resolve;
  });
  const stop = (): Promise<void> => {
    stopping ??= (async () => {
      store.record({ level: ACTIVITY_LEVEL.INFO, source: 'runtime', message: 'stopping' });
      for (const step of steps.splice(0).reverse()) {
        await Promise.resolve(step()).catch(() => undefined);
      }
      announceStopped();
    })();
    return stopping;
  };
  let surveyed: Promise<void> | undefined;
  const control = createEywariaTplMfipControl({
    store,
    settings,
    toolchains,
    surveyed: () => (surveyed ??= toolchains.survey()),
    browserLink,
    stop,
  });
  return {
    home,
    settings,
    store,
    toolchains,
    control,
    stopped,
    stop,
    onStop: (step) => void steps.push(step),
  };
}
