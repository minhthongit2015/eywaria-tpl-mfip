import type { CommandSpec } from '@eywaria-libs/cli-kit';
import type { CliServices } from '../CliServices';
import { settingsCommand } from './settingsCommand';
import { startCommand } from './startCommand';
import { statusCommand } from './statusCommand';
import { toolchainsCommand } from './toolchainsCommand';

/**
 * Every command of the CLI - **where an app adds one**: a `CommandSpec` in its own file under
 * `commands/`, listed here. A command opens the app's runtime in its own process with `withRuntime`
 * and calls `EywariaTplMfipControl` on it; only `start` keeps it running.
 */
export const EYWARIA_TPL_MFIP_COMMANDS: readonly CommandSpec<CliServices>[] = [
  startCommand,
  statusCommand,
  settingsCommand,
  toolchainsCommand,
];
