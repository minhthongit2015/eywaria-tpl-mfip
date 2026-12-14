import { LiveScreen } from '@eywaria-libs/cli-kit';
import type { RuntimeState, EywariaTplMfipControl } from '@eywaria-tpl-mfip/core';
import { EYWARIA_TPL_MFIP_EVENTS, type RuntimeChangeListener } from '@eywaria-tpl-mfip/core';
import { renderStatusFrame } from './renderStatusFrame';

/**
 * Draws the runtime's state in place, once now and again on every `changed` it announces, until
 * `until` settles. Event-driven: nothing is redrawn while nothing changes. The last frame stays on
 * screen with the cursor under it.
 */
export async function watchRuntime(
  control: Pick<EywariaTplMfipControl, 'status' | 'on' | 'off'>,
  stream: NodeJS.WriteStream,
  appName: string,
  until: Promise<unknown>,
): Promise<void> {
  const screen = new LiveScreen(stream);
  const draw = (state: RuntimeState): void => screen.draw(renderStatusFrame(state, appName));
  const listener: RuntimeChangeListener = (state) => draw(state);
  await control.on(EYWARIA_TPL_MFIP_EVENTS.CHANGED, listener);
  draw(await control.status());
  try {
    await until;
  } finally {
    await Promise.resolve(control.off(EYWARIA_TPL_MFIP_EVENTS.CHANGED, listener)).catch(
      () => undefined,
    );
    screen.finish();
  }
}
