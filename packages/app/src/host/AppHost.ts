import type { RuntimeConnection } from './RuntimeConnection';
import type { DeliveryKind } from './DeliveryKind';

/**
 * Everything the pages need from whichever delivery is showing them - the whole seam between the
 * product surface and its shell.
 *
 * The pages never open a socket or read a file: the delivery knows how it reaches the runtime (the
 * desktop shell runs the runtime as its child and hands over the token the child handed it; the browser redeems the
 * one-time ticket it was opened with for a session cookie) and returns the same connection.
 */
export interface AppHost {
  readonly delivery: DeliveryKind;
  /**
   * Whether `connect` starts the runtime when none answers (the desktop shell does - its child; a
   * browser cannot). A delivery that cannot start one may reconnect on its own when the page is
   * looked at again, since doing so never brings back an app that was stopped on purpose.
   */
  readonly connectStartsRuntime: boolean;
  /** Opens a line to the running runtime; rejects with a sentence a person can act on. */
  connect(): Promise<RuntimeConnection>;
  /** Shows the window once the first route has painted. A browser has nothing to reveal. */
  revealWindow(): Promise<void>;
}
