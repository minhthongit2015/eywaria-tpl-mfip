import { CliApp } from '@eywaria-libs/cli-kit';
import type { TerminalOptions } from '@eywaria-libs/cli-kit';
import { APP_INFO } from '@eywaria-tpl-mfip/core';
import { appHome } from '@eywaria-tpl-mfip/runtime';
import type { CliServices } from './CliServices';
import { EYWARIA_TPL_MFIP_COMMANDS } from './commands/EYWARIA_TPL_MFIP_COMMANDS';
import { runtimeRefusalAsCliError } from './exit/runtimeRefusalAsCliError';

/**
 * The CLI face. A bare run at a terminal opens the interactive shell; anywhere else every command
 * is scripted: `--json` on stdout, `--no-input` never prompts, and the exit code says how it went.
 */
export function createEywariaTplMfipCli(options: { readonly terminal?: TerminalOptions } = {}) {
  return new CliApp<CliServices>({
    name: APP_INFO.id,
    summary: APP_INFO.description,
    version: APP_INFO.version,
    json: true,
    services: ({ cwd }) => ({ home: appHome(), workspaceRoot: cwd }),
    commands: EYWARIA_TPL_MFIP_COMMANDS,
    expectedError: runtimeRefusalAsCliError,
    interactive: {
      featured: ['status', 'settings explain', 'toolchains list', 'start --view browser'],
    },
    ...(options.terminal === undefined ? {} : { terminal: options.terminal }),
  });
}
