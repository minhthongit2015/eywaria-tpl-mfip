import type { Settings } from '@eywaria-libs/app-platform/settings';
import type { EYWARIA_TPL_MFIP_SETTINGS } from './EYWARIA_TPL_MFIP_SETTINGS';

/** The runtime's settings, opened over their layers. */
export type EywariaTplMfipSettings = Settings<(typeof EYWARIA_TPL_MFIP_SETTINGS)['tree']>;
