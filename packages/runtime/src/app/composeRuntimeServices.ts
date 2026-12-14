import { EywariaConnectionService } from '../eywaria/EywariaConnectionService';
import type { RuntimeService } from './RuntimeService';

/**
 * The services a running app runs, in start order - **where an app adds what it does while it
 * runs** (`start`, `--web`, the window; a CLI command opens the runtime without them).
 *
 * Each one is given the same context (settings, the state store, toolchains, the runtime's control)
 * and writes what it does to the store, from which every face draws. A capability a face calls is
 * also a method on `EywariaTplMfipControl`; a service is what runs between those calls.
 */
export function composeRuntimeServices(): RuntimeService[] {
  return [new EywariaConnectionService()];
}
