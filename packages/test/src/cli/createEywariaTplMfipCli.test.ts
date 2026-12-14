import { describe, expect, it } from 'vitest';
import { createTestTerminal } from '@eywaria-libs/cli-kit/testing';
import { createEywariaTplMfipCli } from '@eywaria-tpl-mfip/cli';
import { isolateAppHome } from '../support';

isolateAppHome('cli-suite');

async function run(args: readonly string[]) {
  const terminal = createTestTerminal({ tty: false });
  const code = await createEywariaTplMfipCli({ terminal: terminal.options }).run([...args]);
  return { code, stdout: terminal.stdout.plain, stderr: terminal.stderr.plain };
}

/** Every command opens the app's runtime in the CLI's own process; nothing else needs to run. */
describe('the CLI, holding the runtime itself', () => {
  it('status: this process, its toolchains, and no Eywaria connection', async () => {
    const { code, stdout } = await run(['status', '--json']);
    expect(code).toBe(0);
    const state = JSON.parse(stdout) as { pid: number; eywaria: { status: string } };
    expect(state.pid).toBe(process.pid);
    expect(state.eywaria.status).toBe('idle');
  });

  it('explains every setting', async () => {
    const { code, stdout } = await run(['settings', 'explain', 'control.port', '--json']);
    expect(code).toBe(0);
    expect(JSON.parse(stdout)).toMatchObject({ path: 'control.port', value: 4470 });
  });

  it('sets a setting in the user file, and a later command reads it', async () => {
    expect((await run(['settings', 'set', 'control.port', '4479', '--json'])).code).toBe(0);
    const { stdout } = await run(['settings', 'get', 'control.port', '--json']);
    expect(JSON.parse(stdout)).toBe(4479);
    expect((await run(['settings', 'unset', 'control.port'])).code).toBe(0);
  });
});
