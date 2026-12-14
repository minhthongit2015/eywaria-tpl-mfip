/**
 * The runtime, as a face holds it and a test drives it: `openEywariaTplMfip` (for one command) and
 * `startEywariaTplMfip` (running, serving the other faces) are the composition roots;
 * `composeRuntimeServices` is where an app adds what it does while it runs;
 * `EYWARIA_TPL_MFIP_SETTINGS` and `EYWARIA_TPL_MFIP_TOOLCHAINS` are where it declares what it can be
 * told and what it runs with.
 */
export * from './app/index';
export * from './control/index';
export * from './eywaria/index';
export * from './home/index';
export * from './settings/index';
export * from './toolchains/index';
export * from './web/index';
