import { createSignal } from 'solid-js';
import {
  EYWARIA_TPL_MFIP_EVENTS,
  type RuntimeChangeListener,
  type RuntimeState,
  type EywariaTplMfipControl,
} from '@eywaria-tpl-mfip/core';
import type { AppHost } from '../host/AppHost';
import type { RuntimeConnection } from '../host/RuntimeConnection';
import { RUNTIME_LINK_STATUS, type RuntimeLinkStatus } from './RUNTIME_LINK_STATUS';
import type { RuntimeSession } from './RuntimeSession';

/**
 * Opens the line to the runtime and keeps its state in a signal: one `status()` read on connect,
 * then every `changed` the runtime announces. No page asks the runtime for its state again - each
 * draws from this one signal, which moves only when the runtime says something changed.
 *
 * When the line closes the session says so and waits: reconnecting is the person's choice
 * (`reconnect`), because a runtime that was stopped on purpose should not be restarted by a page
 * left open. A delivery whose `connect` cannot start a runtime (the browser) also tries once each
 * time the page is looked at again - shown, or focused - which is an event of the person's, not a
 * timer: after a runtime restart the page is back the moment someone returns to it.
 */
export function createRuntimeSession(host: AppHost): RuntimeSession {
  const [link, setLink] = createSignal<RuntimeLinkStatus>(RUNTIME_LINK_STATUS.CONNECTING);
  const [error, setError] = createSignal<string>();
  const [state, setState] = createSignal<RuntimeState>();
  const [control, setControl] = createSignal<EywariaTplMfipControl>();
  let connection: RuntimeConnection | undefined;
  let disposed = false;

  const listener: RuntimeChangeListener = (next) => {
    setState(next);
  };

  const open = async (): Promise<void> => {
    setLink(RUNTIME_LINK_STATUS.CONNECTING);
    setError(undefined);
    try {
      const opened = await host.connect();
      if (disposed) {
        opened.close();
        return;
      }
      connection = opened;
      opened.onClosed(() => {
        if (connection !== opened) return;
        connection = undefined;
        setControl(undefined);
        setLink(RUNTIME_LINK_STATUS.CLOSED);
      });
      await opened.control.on(EYWARIA_TPL_MFIP_EVENTS.CHANGED, listener);
      setState(await opened.control.status());
      setControl(() => opened.control);
      setLink(RUNTIME_LINK_STATUS.CONNECTED);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setLink(RUNTIME_LINK_STATUS.FAILED);
    }
  };

  void open();

  const reconnect = (): void => {
    if (link() === RUNTIME_LINK_STATUS.CONNECTING || link() === RUNTIME_LINK_STATUS.CONNECTED)
      return;
    void open();
  };
  const onReturn = (): void => {
    if (document.visibilityState === 'visible') reconnect();
  };
  const watchesReturn = !host.connectStartsRuntime && typeof window !== 'undefined';
  if (watchesReturn) {
    window.addEventListener('focus', onReturn);
    document.addEventListener('visibilitychange', onReturn);
  }

  return {
    link,
    error,
    state,
    control,
    reconnectsOnReturn: watchesReturn,
    reconnect,
    dispose() {
      disposed = true;
      if (watchesReturn) {
        window.removeEventListener('focus', onReturn);
        document.removeEventListener('visibilitychange', onReturn);
      }
      connection?.close();
      connection = undefined;
    },
  };
}
