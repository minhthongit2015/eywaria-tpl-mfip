import type { AppHome } from '@eywaria-libs/app-platform/home';
import { openSettings, standardSettingsLayers } from '@eywaria-libs/app-platform/settings';
import { EYWARIA_TPL_MFIP_SETTINGS } from './EYWARIA_TPL_MFIP_SETTINGS';
import type { EywariaTplMfipSettings } from './EywariaTplMfipSettings';
import type { OpenEywariaTplMfipSettingsOptions } from './OpenEywariaTplMfipSettingsOptions';

/** Opens the runtime's settings over app-platform's standard layers. */
export function openEywariaTplMfipSettings(
  home: AppHome,
  options: OpenEywariaTplMfipSettingsOptions = {},
): EywariaTplMfipSettings {
  return openSettings(
    EYWARIA_TPL_MFIP_SETTINGS,
    standardSettingsLayers({
      home,
      ...(options.workspaceRoot === undefined ? {} : { workspaceRoot: options.workspaceRoot }),
      ...(options.flags === undefined ? {} : { flags: options.flags }),
      ...(options.env === undefined ? {} : { env: options.env }),
    }),
  );
}
