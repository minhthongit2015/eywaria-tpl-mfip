import { createRoot } from 'solid-js';
import { describe, expect, it } from 'vitest';
import {
  createRuntimeSession,
  RUNTIME_LINK_STATUS,
  type AppHost,
  type RuntimeConnection,
} from '@eywaria-tpl-mfip/app';
import type { RuntimeState } from '@eywaria-tpl-mfip/core';

/**
 * A delivery whose runtime is down until `up()`: `connect` refuses while it is down, and opens a line
 * that `drop()` closes - a runtime restart, as a page sees one.
 */
function deliveryOf(connectStartsRuntime: boolean) {
  let up = true;
  let attempts = 0;
  let closeLine: () => void = () => undefined;
  const host: AppHost = {
    delivery: connectStartsRuntime ? 'desktop' : 'browser',
    connectStartsRuntime,
    async connect(): Promise<RuntimeConnection> {
      attempts += 1;
      if (!up) throw new Error('down');
      const listeners = new Set<() => void>();
      closeLine = () => {
        for (const listener of listeners) listener();
      };
      return {
        control: {
          on: async () => undefined,
          status: async () => ({ pid: 1 }) as unknown as RuntimeState,
        } as never,
        onClosed: (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        close: () => undefined,
      };
    },
    revealWindow: async () => undefined,
  };
  return {
    host,
    attempts: () => attempts,
    drop(): void {
      up = false;
      closeLine();
    },
    up(): void {
      up = true;
    },
  };
}

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('createRuntimeSession across a runtime restart', () => {
  it('in a browser: reconnects by itself when the page is looked at again', async () => {
    const delivery = deliveryOf(false);
    await createRoot(async (dispose) => {
      const session = createRuntimeSession(delivery.host);
      await settled();
      expect(session.link()).toBe(RUNTIME_LINK_STATUS.CONNECTED);
      expect(session.reconnectsOnReturn).toBe(true);

      delivery.drop();
      expect(session.link()).toBe(RUNTIME_LINK_STATUS.CLOSED);
      delivery.up();
      window.dispatchEvent(new Event('focus'));
      await settled();

      expect(session.link()).toBe(RUNTIME_LINK_STATUS.CONNECTED);
      expect(delivery.attempts()).toBe(2);
      session.dispose();
      dispose();
    });
  });

  it('in the desktop window, whose connect starts a runtime: waits for the person', async () => {
    const delivery = deliveryOf(true);
    await createRoot(async (dispose) => {
      const session = createRuntimeSession(delivery.host);
      await settled();
      delivery.drop();
      window.dispatchEvent(new Event('focus'));
      await settled();

      expect(session.reconnectsOnReturn).toBe(false);
      expect(session.link()).toBe(RUNTIME_LINK_STATUS.CLOSED);
      expect(delivery.attempts()).toBe(1);
      session.dispose();
      dispose();
    });
  });
});
