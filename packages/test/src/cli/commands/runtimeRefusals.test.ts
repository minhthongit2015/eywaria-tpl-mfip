import { describe, expect, it } from 'vitest';
import { createTestTerminal } from '@eywaria-libs/cli-kit/testing';
import { createEywariaTplMfipCli } from '@eywaria-tpl-mfip/cli';
import { isolateAppHome } from '../../support';

isolateAppHome('cli-runtime-refusals');

function cli() {
  const terminal = createTestTerminal({ tty: false });
  return { terminal, cli: createEywariaTplMfipCli({ terminal: terminal.options }) };
}

/**
 * A refusal of the runtime the command opened is answered the same way by every command - declared
 * once, as the CLI's `expectedError` - with its sentence and exit 4, never a stack.
 */
describe('a runtime refusal, whichever command meets it', () => {
  it('toolchains ensure: the sentence, exit 4, no stack', async () => {
    const { cli: app, terminal } = cli();
    expect(await app.run(['toolchains', 'ensure', 'nope'])).toBe(4);
    expect(terminal.stderr.plain).toContain('"nope" is not a toolchain this app declares');
    expect(terminal.stderr.plain).not.toMatch(/\n\s+at /);
  });

  it('a refusal under --json is { error, exitCode } on stdout', async () => {
    const { cli: app, terminal } = cli();
    expect(await app.run(['toolchains', 'ensure', 'nope', '--json'])).toBe(4);
    expect(JSON.parse(terminal.stdout.plain)).toMatchObject({ exitCode: 4 });
  });
});
