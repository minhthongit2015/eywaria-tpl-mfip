import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { spawnOwnedProcess } from '@eywaria-libs/app-platform/owned-process';
import { connectControlEndpoint } from '@eywaria/control-endpoint';
import {
  APP_INFO,
  EYWARIA_CONNECTION_STATUS,
  type EywariaTplMfipControl,
} from '@eywaria-tpl-mfip/core';
import type { EywariaTplMfipEndpoint } from '@eywaria-tpl-mfip/runtime';

/** The CLI program from source - what `cli.js` is once built. */
const CLI_MAIN = fileURLToPath(new URL('../../../cli/src/main.ts', import.meta.url));
const home = mkdtempSync(path.join(tmpdir(), 'multi-face-app-runtime-child-'));
afterAll(() => rmSync(home, { recursive: true, force: true }));
/** `<APP_ID>__EYWARIA__CONNECT`: the env layer of the app's settings. */
const CONNECT_VARIABLE = `${APP_INFO.id.toUpperCase().replace(/-/g, '_')}__EYWARIA__CONNECT`;

/**
 * The desktop window's runtime, without a window: started exactly as the Rust shell starts it
 * (`start --view parent --port 0`, stdin piped, never detached), through app-platform's Node half of
 * the same protocol the shell's `runtime_child.rs` speaks.
 */
describe('the runtime child the window owns', () => {
  it('hands its endpoint over, serves it, and stops when its owner closes stdin', async () => {
    const child = await spawnOwnedProcess<EywariaTplMfipEndpoint>({
      executable: process.execPath,
      args: [
        '--import',
        'tsx',
        '--conditions=development',
        CLI_MAIN,
        'start',
        '--view',
        'parent',
        '--port',
        '0',
      ],
      env: { EYWARIA_HOME: home, [CONNECT_VARIABLE]: 'false' },
    });
    const connection = await connectControlEndpoint<EywariaTplMfipControl>({
      url: child.handoff.controlUrl,
      token: child.handoff.token,
    });
    const state = await connection.remote.status();
    expect(state.pid).toBe(child.pid);
    expect(state.webUrl).toBe(child.handoff.webUrl);
    expect(state.eywaria.status).toBe(EYWARIA_CONNECTION_STATUS.DISABLED);
    const closed = new Promise<void>((resolve) => connection.onClosed(resolve));

    expect(await child.release()).toBe(0);
    await closed;
  });
});
