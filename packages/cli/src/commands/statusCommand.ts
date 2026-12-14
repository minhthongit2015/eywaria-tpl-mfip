import type { CommandSpec } from '@eywaria-libs/cli-kit';
import { APP_INFO } from '@eywaria-tpl-mfip/core';
import type { CliServices } from '../CliServices';
import { withRuntime } from '../runtime/withRuntime';
import { renderStatusFrame } from '../view/renderStatusFrame';

/**
 * The app as this command's runtime sees it: its toolchains and what it did. It holds no Eywaria
 * connection (`idle`) and serves no face; `start` is the live view of a running one.
 */
export const statusCommand: CommandSpec<CliServices> = {
  name: 'status',
  summary: 'show the app: its toolchains, its Eywaria connection and its activity',
  async run(ctx) {
    const state = await withRuntime(ctx.services, (control) => control.status());
    ctx.out.result(state, () => {
      for (const line of renderStatusFrame(state, APP_INFO.name)) ctx.out.line(line);
    });
  },
};
