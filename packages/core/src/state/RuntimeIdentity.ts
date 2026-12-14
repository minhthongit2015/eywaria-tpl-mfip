/** Which process holds the runtime, and where its faces reach it - fixed for the life of the process. */
export interface RuntimeIdentity {
  readonly appId: string;
  readonly version: string;
  /** The process holding the runtime: a CLI command, `start` / `--web`, or the window's child. */
  readonly pid: number;
  readonly startedAt: string;
  /**
   * The control socket: `ws://127.0.0.1:<port>/control`. Absent when this process serves no face -
   * a CLI command that opened the runtime for itself and ends with it.
   */
  readonly controlUrl?: string;
  /** The web face it serves: `http://127.0.0.1:<port>/`. Absent like `controlUrl`. */
  readonly webUrl?: string;
}
