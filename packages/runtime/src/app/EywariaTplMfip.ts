import type { EywariaTplMfipControl } from '@eywaria-tpl-mfip/core';
import type { EywariaTplMfipEndpoint } from './EywariaTplMfipEndpoint';

/** The app's runtime, as the process that holds it holds it. */
export interface EywariaTplMfip {
  /** Called directly in this process; the faces of another process reach it through `endpoint`. */
  readonly control: EywariaTplMfipControl;
  /** Where the window and the browser reach it; absent when it was opened for one command. */
  readonly endpoint: EywariaTplMfipEndpoint | undefined;
  /** Its web face, with a one-time ticket: opens signed in, once. Throws without an endpoint. */
  browserLink(): string;
  /** Resolves when it has stopped, whoever asked - a face through `control.stop()`, or `stop()`. */
  readonly stopped: Promise<void>;
  stop(): Promise<void>;
}
