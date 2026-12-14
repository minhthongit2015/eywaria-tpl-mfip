/**
 * The runtime's domain, with no I/O, shared by the runtime and every face: what the runtime is
 * (`APP_INFO`), the state every face shows (`RuntimeState`), the contract every face calls
 * (`EywariaTplMfipControl`), the refusals it gives (`EywariaTplMfipFailure`) and the store that owns the
 * state and announces its changes.
 */
export * from './activity/index';
export * from './control/index';
export * from './failure/index';
export * from './info/index';
export * from './settings/index';
export * from './state/index';
export * from './store/index';
