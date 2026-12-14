import type { Accessor } from 'solid-js';
import type { RuntimeState, EywariaTplMfipControl } from '@eywaria-tpl-mfip/core';
import type { RuntimeLinkStatus } from './RUNTIME_LINK_STATUS';

/** The page's view of the runtime: its state, kept current by the runtime's own `changed` events. */
export interface RuntimeSession {
  readonly link: Accessor<RuntimeLinkStatus>;
  readonly error: Accessor<string | undefined>;
  /** The runtime's latest state; `undefined` until the first one arrives. */
  readonly state: Accessor<RuntimeState | undefined>;
  /** The runtime's control while the line is open. */
  readonly control: Accessor<EywariaTplMfipControl | undefined>;
  /** Whether the line is opened again by itself when the page is shown or focused (`AppHost.connectStartsRuntime` false). */
  readonly reconnectsOnReturn: boolean;
  /** Opens the line again after it closed or failed. */
  reconnect(): void;
  dispose(): void;
}
