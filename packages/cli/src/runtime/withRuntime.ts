import type { EywariaTplMfipControl } from '@eywaria-tpl-mfip/core';
import { openEywariaTplMfip } from '@eywaria-tpl-mfip/runtime';
import type { CliServices } from '../CliServices';

/**
 * Opens the app's runtime in this process for `use`, and stops it after - how every command but
 * `start` reaches the app. The control is called directly: no socket, no token, nothing to find.
 * A refusal it meets is answered by the CLI's `expectedError` (`runtimeRefusalAsCliError`).
 */
export async function withRuntime<T>(
  services: CliServices,
  use: (control: EywariaTplMfipControl) => Promise<T>,
): Promise<T> {
  const app = await openEywariaTplMfip({
    home: services.home,
    workspaceRoot: services.workspaceRoot,
  });
  try {
    return await use(app.control);
  } finally {
    await app.stop();
  }
}
