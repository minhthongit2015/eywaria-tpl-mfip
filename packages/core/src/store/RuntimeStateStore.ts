import type { ActivityEntry } from '../activity/ActivityEntry';
import type { RuntimeChangeListener } from '../control/RuntimeChangeListener';
import type { RuntimeIdentity } from '../state/RuntimeIdentity';
import type { RuntimeState } from '../state/RuntimeState';
import type { EywariaConnectionState } from '../state/EywariaConnectionState';
import type { ToolchainState } from '../state/ToolchainState';

/**
 * The runtime's state, owned in one place: every service writes its part here, and every change is
 * announced once, as the whole new state, to whoever listens - the control endpoint's clients.
 */
export interface RuntimeStateStore {
  snapshot(): RuntimeState;
  /** Where its faces reach it, once it listens - a free port is known only then. */
  setEndpoint(endpoint: Required<Pick<RuntimeIdentity, 'controlUrl' | 'webUrl'>>): void;
  setEywaria(state: EywariaConnectionState): void;
  /** Adds the toolchain, or replaces the one with its id. */
  setToolchain(state: ToolchainState): void;
  record(entry: Omit<ActivityEntry, 'id' | 'at'>): void;
  markSettingsChanged(): void;
  subscribe(listener: RuntimeChangeListener): () => void;
}
