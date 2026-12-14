import { randomBytes } from 'node:crypto';
import {
  sessionKeyAt,
  startControlEndpointHost,
  type ControlEndpointHost,
} from '@eywaria/control-endpoint/node';
import {
  ACTIVITY_LEVEL,
  APP_INFO,
  CONTROL_SESSION_COOKIE,
  CONTROL_SESSION_KEY_FILE,
} from '@eywaria-tpl-mfip/core';
import { RUNTIME_INSTANCE_KEY } from '../eywaria/RUNTIME_INSTANCE_KEY';
import { appHome } from '../home/appHome';
import { fingerprintSettings } from '../settings/fingerprintSettings';
import { watchSettingsFiles } from '@eywaria-libs/app-platform/settings';
import { resolveWebRoot } from '../web/resolveWebRoot';
import { assembleEywariaTplMfip } from './assembleEywariaTplMfip';
import { composeRuntimeServices } from './composeRuntimeServices';
import type { EywariaTplMfip } from './EywariaTplMfip';
import type { EywariaTplMfipEndpoint } from './EywariaTplMfipEndpoint';
import type { StartEywariaTplMfipOptions } from './StartEywariaTplMfipOptions';

/** Where a face on this machine reaches a runtime listening on every interface. */
const LOOPBACK = '127.0.0.1';

/**
 * Runs the app in this process, serving its faces until it stops - the composition root of the
 * runtime, for `start`, `--web` and the window's child.
 *
 * In order: build the settings, the state store, the toolchains and the control; listen (the
 * control socket and the web face on one port - port 0 takes a free one, as the window's child
 * does); follow the settings files; then start the services `composeRuntimeServices` lists.
 * Nothing is written to say it runs: whoever started this process is told where it listens (a
 * terminal by a line, the window's shell by the handoff line). Stopping undoes it in reverse.
 *
 * More than one may run at once - a terminal's `start` and the window, say. Each holds its own
 * runtime and is its own instance of the app's eywarian; they share the files in the app's home,
 * and each follows the other's setting changes through `watchSettingsFiles`.
 */
export async function startEywariaTplMfip(
  options: StartEywariaTplMfipOptions = {},
): Promise<EywariaTplMfip> {
  const home = options.home ?? appHome();
  let served: ControlEndpointHost | undefined;
  const browserLink = (): string => {
    if (!served) throw new Error('the web face is not being served yet');
    return served.issueBrowserLink().url.replace(`//${host}:`, `//${reachAt}:`);
  };
  const app = assembleEywariaTplMfip(
    { ...options, home },
    (startedAt) => ({ appId: APP_INFO.id, version: APP_INFO.version, pid: process.pid, startedAt }),
    browserLink,
  );
  const { host, port } = app.settings.current().values.control;
  const reachAt = host === '0.0.0.0' || host === '::' ? LOOPBACK : host;
  const token = randomBytes(32).toString('base64url');
  const webRoot = options.webRoot ?? resolveWebRoot();
  try {
    served = await startControlEndpointHost({
      target: app.control,
      token,
      host,
      port,
      cookieName: CONTROL_SESSION_COOKIE,
      // Kept in the home, so a page that held a session keeps it when the app is started again.
      sessionKey: sessionKeyAt(home.path(CONTROL_SESSION_KEY_FILE)),
      ...(options.exposeBeyondLoopback === undefined
        ? {}
        : { exposeBeyondLoopback: options.exposeBeyondLoopback }),
      ...(options.allowedOrigins === undefined ? {} : { allowedOrigins: options.allowedOrigins }),
      ...(webRoot === undefined ? {} : { webRoot }),
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
      throw new Error(
        `Port ${port} is taken - by this app running in another terminal, or by another program. Choose another with --port, or the control.port setting.`,
        { cause: error },
      );
    }
    throw error;
  }
  const listening = served;
  app.onStop(() => listening.close());
  // The control is the endpoint's target, so it was built before the endpoint listened; the port
  // is known only now, so the state learns where it is served now.
  const endpoint: EywariaTplMfipEndpoint = {
    controlUrl: `ws://${reachAt}:${listening.port}/control`,
    webUrl: `http://${reachAt}:${listening.port}/`,
    token,
  };
  app.store.setEndpoint({ controlUrl: endpoint.controlUrl, webUrl: endpoint.webUrl });

  let fingerprint = fingerprintSettings(app.settings.current());
  app.onStop(
    app.settings.onChange((resolved) => {
      // Announced on every reload - a write through a face is followed by the file watcher's
      // reload of the same file - so only a change in what the layers say is a change.
      const next = fingerprintSettings(resolved);
      if (next === fingerprint) return;
      fingerprint = next;
      app.store.markSettingsChanged();
      app.store.record({
        level: ACTIVITY_LEVEL.INFO,
        source: 'settings',
        message: 'settings changed',
      });
    }),
  );
  app.onStop(watchSettingsFiles(app.settings));
  app.store.record({
    level: ACTIVITY_LEVEL.INFO,
    source: 'runtime',
    message: `listening on ${endpoint.webUrl}`,
  });

  const context = {
    home,
    settings: app.settings,
    store: app.store,
    toolchains: app.toolchains,
    control: app.control,
    instanceKey: options.instanceKey ?? RUNTIME_INSTANCE_KEY.CLI,
  };
  try {
    for (const service of options.services ?? composeRuntimeServices()) {
      await service.start(context);
      app.onStop(() => service.stop());
    }
  } catch (error) {
    // A service that cannot start fails the start - after the ones before it and the endpoint stop.
    await app.stop();
    throw error;
  }
  // Surveyed now rather than when a face first asks, so the first page already shows them.
  void app.control.listToolchains();

  return { control: app.control, endpoint, browserLink, stopped: app.stopped, stop: app.stop };
}
