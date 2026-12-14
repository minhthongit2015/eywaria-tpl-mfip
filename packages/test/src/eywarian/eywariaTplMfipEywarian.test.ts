import { describe, expect, it, vi } from 'vitest';
import { APP_INFO, type RuntimeState } from '@eywaria-tpl-mfip/core';
import { createEywariaTplMfipEywarianDef } from '@eywaria-tpl-mfip/eywarian';

describe('createEywariaTplMfipEywarianDef', () => {
  const status = vi.fn(async () => ({ pid: 1 }) as RuntimeState);
  const definition = createEywariaTplMfipEywarianDef({ status });

  it('registers under the app’s own id', () => {
    expect(definition.id).toBe(`eywarian:${APP_INFO.id}`);
  });

  it('publishes the runtime’s status as an own property, so it survives JSON across LiteRPC', async () => {
    const api = definition.api as { runtime: { status(): Promise<RuntimeState> } };
    expect(Object.keys(api.runtime)).toContain('status');
    await expect(api.runtime.status()).resolves.toEqual({ pid: 1 });
  });

  it('answers a task', async () => {
    const answer = await definition.taskHandler?.handle({ id: 't-1' } as never, {} as never);
    expect(answer).toEqual({ type: 'text', data: `${APP_INFO.id} received task: t-1` });
  });
});
