/** Where the page's line to the runtime stands. */
export const RUNTIME_LINK_STATUS = Object.freeze({
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  /** The runtime stopped, or the line dropped; a person can connect again. */
  CLOSED: 'closed',
  /** The line could not open; `error` says why. */
  FAILED: 'failed',
} as const);

export type RuntimeLinkStatus = (typeof RUNTIME_LINK_STATUS)[keyof typeof RUNTIME_LINK_STATUS];
