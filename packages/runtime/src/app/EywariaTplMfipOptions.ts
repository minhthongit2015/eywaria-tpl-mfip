import type { AppHome } from '@eywaria-libs/app-platform/home';
import type { SettingsDocument } from '@eywaria-libs/app-platform/settings';
import type { ToolchainProvisioner } from '@eywaria-libs/app-platform/toolchain';

/** How the runtime is opened. Every field is optional; the CLI fills them from where it runs. */
export interface EywariaTplMfipOptions {
  /** Default: `appHome()`. */
  readonly home?: AppHome;
  /** The workspace whose `.eywaria/<app-id>.json` is a settings layer. */
  readonly workspaceRoot?: string;
  /** Settings the command line set: `{ control: { port: 4470 } }`. */
  readonly flags?: SettingsDocument;
  readonly env?: Readonly<Record<string, string | undefined>>;
  /** Default: app-platform's, which downloads from the publisher. */
  readonly toolchainProvisioner?: ToolchainProvisioner;
}
