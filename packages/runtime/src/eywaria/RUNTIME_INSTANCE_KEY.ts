/**
 * Which instance of the app's standalone eywarian a process that runs the app registers as - one
 * per face, so the window and a `--web` process running at once are two instances Eywaria can
 * address, instead of the newer one taking the other over. The same face started again is the
 * same instance, with the same id.
 */
export const RUNTIME_INSTANCE_KEY = Object.freeze({
  /** `start` in a terminal. */
  CLI: 'cli',
  /** `--web` / `start --view browser`. */
  WEB: 'web',
  /** The child the desktop window runs. */
  DESKTOP: 'desktop',
} as const);
