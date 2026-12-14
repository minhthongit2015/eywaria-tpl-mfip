/**
 * Where the faces of a runtime that serves them reach it - and, as one JSON line on stdout, what
 * the window's child hands to the Rust shell that owns it (`start --view parent`).
 */
export interface EywariaTplMfipEndpoint {
  /** The control socket: `ws://127.0.0.1:<port>/control`. */
  readonly controlUrl: string;
  /** The web face: `http://127.0.0.1:<port>/`. */
  readonly webUrl: string;
  /** What a client presents on the control socket; made for this process, never written down. */
  readonly token: string;
}
