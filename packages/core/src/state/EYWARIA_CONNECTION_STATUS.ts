/** Where the runtime's connection to Eywaria stands. */
export const EYWARIA_CONNECTION_STATUS = Object.freeze({
  /** The `eywaria.connect` setting is off: the app runs on its own. */
  DISABLED: 'disabled',
  /**
   * This process holds no connection: a CLI command that ends before one would be of use. The app
   * connects while it runs - `start`, `--web`, the window.
   */
  IDLE: 'idle',
  /** Dialling, signing in or registering - including waiting out a server that is not up yet. */
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  /** Refused for good (a key the server refused, or a newer process took the instance over); the detail says why. */
  FAILED: 'failed',
} as const);

export type EywariaConnectionStatus =
  (typeof EYWARIA_CONNECTION_STATUS)[keyof typeof EYWARIA_CONNECTION_STATUS];
