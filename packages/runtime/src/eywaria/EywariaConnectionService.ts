import type { StandaloneEywarianConnection } from '@eywaria-tpl-mfip/client';
import {
  StandaloneEywarianConnectionEventType,
  StandaloneEywarianSignOutCause,
  bootstrapEywariaClient,
} from '@eywaria-tpl-mfip/client';
import {
  ACTIVITY_LEVEL,
  APP_INFO,
  EYWARIA_CONNECTION_STATUS,
  type ActivityLevel,
  type RuntimeStateStore,
  type EywariaConnectionStatus,
} from '@eywaria-tpl-mfip/core';
import { createEywariaTplMfipEywarianDef } from '@eywaria-tpl-mfip/eywarian';
import type { RuntimeService } from '../app/RuntimeService';
import type { RuntimeServiceContext } from '../app/RuntimeServiceContext';

/**
 * Keeps a running app connected to Eywaria as its standalone eywarian - as the instance its face
 * names (`RUNTIME_INSTANCE_KEY`) - and its connection in the state.
 *
 * Started without waiting for the connection: an app whose Eywaria server is not up yet still
 * serves its faces, and the connection - which waits the server out, signs in with the app's own
 * key and registers again on every new session - narrates where it is through its log, which
 * becomes the state's `eywaria` and the activity list.
 *
 * Connected is the connection's to say, never the socket's: a new session is `onSession`, its loss
 * `signed-out` (the socket lost, or the session ended while it stayed up), and a re-sign-in the
 * server refuses (a revoked key, a suspended app) `sign-in-refused`. Until 2026-11-19 the state read
 * Connected from the first session on, whatever happened to it (Eywaria Station's redesign.md S12).
 */
export class EywariaConnectionService implements RuntimeService {
  readonly id = 'eywaria';
  #connection: StandaloneEywarianConnection | undefined;
  #store: RuntimeStateStore | undefined;
  /**
   * Cancels the connection being opened: aborted when the service stops, it ends a first connect
   * still waiting for a server that is not up, which would otherwise keep the process alive for as long
   * as the server stays down.
   */
  #opening: AbortController | undefined;
  #stopped = false;

  async start(context: RuntimeServiceContext): Promise<void> {
    const store = context.store;
    this.#store = store;
    if (!context.settings.current().values.eywaria.connect) {
      this.#set(EYWARIA_CONNECTION_STATUS.DISABLED, 'eywaria.connect is off');
      return;
    }
    this.#set(EYWARIA_CONNECTION_STATUS.CONNECTING);
    const definition = createEywariaTplMfipEywarianDef(context.control, (summary) =>
      this.#say(ACTIVITY_LEVEL.INFO, `ecosystem reachable - ${summary}`),
    );
    const narrate = (level: ActivityLevel) => (message: string) => {
      if (this.#stopped) return;
      this.#say(level, message);
      if (store.snapshot().eywaria.status === EYWARIA_CONNECTION_STATUS.CONNECTING) {
        this.#set(EYWARIA_CONNECTION_STATUS.CONNECTING, message);
      }
    };
    const opening = new AbortController();
    this.#opening = opening;
    void bootstrapEywariaClient(definition, {
      signal: opening.signal,
      instanceRegistration: {
        instanceKey: context.instanceKey,
        // The same face started twice (two windows): the newer one holds the instance.
        onTakenOver: () =>
          this.#set(
            EYWARIA_CONNECTION_STATUS.FAILED,
            `a newer ${context.instanceKey} process of this app took this instance over`,
          ),
      },
      log: {
        info: narrate(ACTIVITY_LEVEL.INFO),
        warn: narrate(ACTIVITY_LEVEL.WARN),
        error: narrate(ACTIVITY_LEVEL.ERROR),
      },
    }).then(
      (connection) => {
        if (this.#stopped) {
          void connection.dispose();
          return;
        }
        this.#connection = connection;
        this.#set(EYWARIA_CONNECTION_STATUS.CONNECTED);
        connection.onSession(() => this.#set(EYWARIA_CONNECTION_STATUS.CONNECTED, 'new session'));
        connection.on(StandaloneEywarianConnectionEventType.SIGNED_OUT, ({ cause }) => {
          if (this.#stopped) return;
          this.#set(
            EYWARIA_CONNECTION_STATUS.CONNECTING,
            cause === StandaloneEywarianSignOutCause.CONNECTION_LOST
              ? 'connection lost'
              : 'session ended',
          );
        });
        connection.on(StandaloneEywarianConnectionEventType.SIGN_IN_REFUSED, ({ reason }) => {
          if (this.#stopped) return;
          // Its log has already said why, in the activity; the state keeps the reason.
          this.#set(EYWARIA_CONNECTION_STATUS.FAILED, reason);
        });
      },
      (error: unknown) => {
        if (this.#stopped) return;
        // Its log has already said why, in the activity; the state keeps the reason.
        this.#set(
          EYWARIA_CONNECTION_STATUS.FAILED,
          error instanceof Error ? error.message : String(error),
        );
      },
    );
  }

  async stop(): Promise<void> {
    this.#stopped = true;
    this.#opening?.abort();
    this.#opening = undefined;
    await this.#connection?.dispose();
    this.#connection = undefined;
  }

  #set(status: EywariaConnectionStatus, detail?: string): void {
    this.#store?.setEywaria({
      status,
      eywarianId: APP_INFO.id,
      ...(detail === undefined ? {} : { detail }),
      since: new Date().toISOString(),
    });
  }

  #say(level: ActivityLevel, message: string): void {
    this.#store?.record({ level, source: this.id, message });
  }
}
