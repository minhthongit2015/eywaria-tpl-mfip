import type { CommandSpec } from '@eywaria-libs/cli-kit';
import type { CliServices } from '../CliServices';
import { withRuntime } from '../runtime/withRuntime';

/** The runtimes and tools the app runs things with; this command's own runtime installs one. */
export const toolchainsCommand: CommandSpec<CliServices> = {
  name: 'toolchains',
  summary: 'list the toolchains, and install a missing one',
  commands: [
    {
      name: 'list',
      summary: 'every toolchain and where it stands',
      async run(ctx) {
        const toolchains = await withRuntime(ctx.services, (control) => control.listToolchains());
        ctx.out.result(toolchains, () =>
          ctx.out.table({
            columns: ['id', 'name', 'status', 'version', 'source', 'executable'],
            rows: toolchains.map((toolchain) => [
              toolchain.id,
              toolchain.displayName,
              toolchain.status,
              toolchain.version ?? '-',
              toolchain.source ?? '-',
              toolchain.executable ?? '-',
            ]),
          }),
        );
      },
    },
    {
      name: 'ensure',
      summary: 'find a toolchain, installing it into the app’s home when the machine lacks it',
      positionals: [{ name: 'id', required: true }],
      async run(ctx, args) {
        const id = args.positional(0, 'id');
        const spinner = ctx.out.spinner(`ensuring ${id}`);
        const progress = (state: {
          toolchains: readonly { id: string; progress?: { message: string } }[];
        }) => {
          const message = state.toolchains.find((each) => each.id === id)?.progress?.message;
          if (message) spinner.update(message);
        };
        try {
          const ready = await withRuntime(ctx.services, async (control) => {
            await control.on('changed', progress);
            return control.ensureToolchain(id);
          });
          spinner.succeed(
            `${ready.displayName} ${ready.version ?? ''} (${ready.source ?? 'ready'})`,
          );
          ctx.out.result(ready, () => ctx.out.line(ready.executable ?? ''));
        } catch (error) {
          spinner.fail(error instanceof Error ? error.message : String(error));
          throw error;
        }
      },
    },
  ],
};
