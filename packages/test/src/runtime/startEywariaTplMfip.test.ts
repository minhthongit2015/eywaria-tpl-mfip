import { readdirSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { connectControlEndpoint } from '@eywaria/control-endpoint';
import {
  EYWARIA_CONNECTION_STATUS,
  TOOLCHAIN_STATUS,
  type EywariaTplMfipControl,
  type RuntimeState,
} from '@eywaria-tpl-mfip/core';
import {
  appHome,
  openEywariaTplMfip,
  startEywariaTplMfip,
  type EywariaTplMfip,
} from '@eywaria-tpl-mfip/runtime';
import { endpointOf, fakeProvisioner, freePort, isolateAppHome } from '../support';

isolateAppHome('runtime-suite');

/**
 * The runtime end to end: opened in this process for a command, and started the way `start`,
 * `--web` and the window's child start it - then driven through its control endpoint with the
 * token it holds, LiteRPC calls and its `changed` event carried back over the socket.
 */
const running: EywariaTplMfip[] = [];

async function start(port?: number): Promise<EywariaTplMfip> {
  const app = await startEywariaTplMfip({
    flags: { control: { port: port ?? (await freePort()) }, eywaria: { connect: false } },
    toolchainProvisioner: fakeProvisioner(),
    services: [],
  });
  running.push(app);
  return app;
}

function connect(app: EywariaTplMfip) {
  const endpoint = endpointOf(app);
  return connectControlEndpoint<EywariaTplMfipControl>({
    url: endpoint.controlUrl,
    token: endpoint.token,
  });
}

function settingsChangeOn(control: EywariaTplMfipControl): Promise<RuntimeState> {
  return new Promise((resolve) => {
    void control.on('changed', (state: RuntimeState) => {
      if (state.settingsRevision > 0) resolve(state);
    });
  });
}

afterEach(async () => {
  for (const app of running.splice(0)) await app.stop();
});

describe('openEywariaTplMfip', () => {
  it('answers a command in this process, serving nothing and holding no connection', async () => {
    const app = await openEywariaTplMfip({ toolchainProvisioner: fakeProvisioner() });
    const state = await app.control.status();
    expect(app.endpoint).toBeUndefined();
    expect(state.pid).toBe(process.pid);
    expect(state.controlUrl).toBeUndefined();
    expect(state.eywaria.status).toBe(EYWARIA_CONNECTION_STATUS.IDLE);
    expect(state.toolchains[0]?.status).toBe(TOOLCHAIN_STATUS.READY);
    expect(() => app.browserLink()).toThrow(/serves no face/);
    await app.stop();
  });
});

describe('startEywariaTplMfip', () => {
  it('answers a token holder, and writes nothing to say it runs', async () => {
    const app = await start();
    const before = readdirSync(appHome().ensure());
    const connection = await connect(app);
    const state = await connection.remote.status();
    expect(state.pid).toBe(process.pid);
    expect(state.controlUrl).toBe(endpointOf(app).controlUrl);
    expect(before).not.toContain('daemon.json');
    connection.close();
  });

  it('takes a free port when asked for port 0, as the window’s child does', async () => {
    const app = await start(0);
    expect(endpointOf(app).webUrl).toMatch(/^http:\/\/127\.0\.0\.1:(?!0\/)\d+\/$/);
    expect((await app.control.status()).webUrl).toBe(endpointOf(app).webUrl);
  });

  it('carries a settings change to a subscribed face as an event', async () => {
    const app = await start();
    const connection = await connect(app);
    const changed = settingsChangeOn(connection.remote);
    const view = await connection.remote.setSetting('user', 'toolchains.preferSystem', false);
    expect(view).toMatchObject({
      path: 'toolchains.preferSystem',
      value: false,
      decidedBy: 'user',
    });
    expect((await changed).settingsRevision).toBe(1);
    const report = await connection.remote.explainSettings();
    expect(report.layers.filter((layer) => layer.writable).map((layer) => layer.id)).toEqual([
      'user',
    ]);
    expect(report.settings.find((each) => each.path === 'eywaria.connect')?.decidedBy).toBe(
      'flags',
    );
    await connection.remote.unsetSetting('user', 'toolchains.preferSystem');
    connection.close();
  });

  it('follows a setting another process of the app wrote, through the file', async () => {
    const window = await start();
    const changed = settingsChangeOn(window.control);
    // A CLI command in another terminal: its own runtime, writing the same user file.
    const command = await openEywariaTplMfip({ toolchainProvisioner: fakeProvisioner() });
    await command.control.setSetting('user', 'eywaria.connect', false);
    await command.stop();
    expect((await changed).settingsRevision).toBeGreaterThan(0);
    const report = await window.control.explainSettings();
    expect(report.settings.find((each) => each.path === 'eywaria.connect')?.contributions).toEqual(
      expect.arrayContaining([expect.objectContaining({ layer: 'user', value: false })]),
    );
    await window.control.unsetSetting('user', 'eywaria.connect');
  });

  it('surveys and installs toolchains through the provisioner', async () => {
    const app = await start();
    await expect(app.control.ensureToolchain('node')).resolves.toMatchObject({
      status: TOOLCHAIN_STATUS.READY,
      source: 'system',
    });
    await expect(app.control.ensureToolchain('nothing')).rejects.toThrow(/not a toolchain/);
  });

  it('stops when a face asks', async () => {
    const app = await start();
    running.length = 0;
    await app.control.stop();
    await app.stopped;
    await expect(fetch(endpointOf(app).webUrl)).rejects.toThrow();
  });

  it('gives the browser a one-time link to its web face', async () => {
    const app = await start();
    expect(app.browserLink()).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/#ticket=[\w-]+$/);
  });
});
