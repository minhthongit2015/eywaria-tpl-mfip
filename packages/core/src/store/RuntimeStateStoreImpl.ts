import type { ActivityEntry } from '../activity/ActivityEntry';
import type { RuntimeChangeListener } from '../control/RuntimeChangeListener';
import type { RuntimeIdentity } from '../state/RuntimeIdentity';
import type { RuntimeState } from '../state/RuntimeState';
import type { EywariaConnectionState } from '../state/EywariaConnectionState';
import type { ToolchainState } from '../state/ToolchainState';
import type { RuntimeStateStore } from './RuntimeStateStore';

/** How many activity entries the state keeps; older ones fall off the front. */
const DEFAULT_ACTIVITY_LIMIT = 200;

export class RuntimeStateStoreImpl implements RuntimeStateStore {
  #state: RuntimeState;
  readonly #listeners = new Set<RuntimeChangeListener>();
  readonly #now: () => Date;
  readonly #activityLimit: number;
  #nextActivityId = 1;

  constructor(
    identity: RuntimeIdentity,
    eywaria: EywariaConnectionState,
    options: { readonly now?: () => Date; readonly activityLimit?: number } = {},
  ) {
    this.#now = options.now ?? (() => new Date());
    this.#activityLimit = options.activityLimit ?? DEFAULT_ACTIVITY_LIMIT;
    this.#state = {
      ...identity,
      eywaria,
      toolchains: [],
      activity: [],
      settingsRevision: 0,
      revision: 0,
    };
  }

  snapshot(): RuntimeState {
    return this.#state;
  }

  setEndpoint(endpoint: Required<Pick<RuntimeIdentity, 'controlUrl' | 'webUrl'>>): void {
    this.#change({ controlUrl: endpoint.controlUrl, webUrl: endpoint.webUrl });
  }

  setEywaria(state: EywariaConnectionState): void {
    this.#change({ eywaria: state });
  }

  setToolchain(state: ToolchainState): void {
    const others = this.#state.toolchains.filter((toolchain) => toolchain.id !== state.id);
    const index = this.#state.toolchains.findIndex((toolchain) => toolchain.id === state.id);
    const toolchains = [...others];
    toolchains.splice(index < 0 ? others.length : index, 0, state);
    this.#change({ toolchains });
  }

  record(entry: Omit<ActivityEntry, 'id' | 'at'>): void {
    const added: ActivityEntry = {
      ...entry,
      id: this.#nextActivityId++,
      at: this.#now().toISOString(),
    };
    this.#change({ activity: [...this.#state.activity, added].slice(-this.#activityLimit) });
  }

  markSettingsChanged(): void {
    this.#change({ settingsRevision: this.#state.settingsRevision + 1 });
  }

  subscribe(listener: RuntimeChangeListener): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  #change(patch: Partial<RuntimeState>): void {
    this.#state = { ...this.#state, ...patch, revision: this.#state.revision + 1 };
    for (const listener of this.#listeners) {
      // One listener that throws - a face whose socket just closed - must not cost the others
      // the change, nor the service that made it.
      try {
        listener(this.#state);
      } catch {
        this.#listeners.delete(listener);
      }
    }
  }
}
