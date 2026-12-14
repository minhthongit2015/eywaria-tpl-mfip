import type { AppHome } from '@eywaria-libs/app-platform/home';

/** What every command is given. */
export interface CliServices {
  readonly home: AppHome;
  /** The workspace whose `.eywaria/<app-id>.json` is a settings layer: where the CLI was run. */
  readonly workspaceRoot: string;
}
