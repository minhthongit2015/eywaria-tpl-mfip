import type { CommandSpec } from '@eywaria-libs/cli-kit';
import { handOffToOwner, whenOwnerLeaves } from '@eywaria-libs/app-platform/owned-process';
import { APP_INFO } from '@eywaria-tpl-mfip/core';
import { RUNTIME_INSTANCE_KEY, startEywariaTplMfip } from '@eywaria-tpl-mfip/runtime';
import type { CliServices } from '../CliServices';
import { watchRuntime } from '../view/watchRuntime';

const VIEWS = ['terminal', 'browser', 'none', 'parent'] as const;
type View = (typeof VIEWS)[number];

/** The eywarian instance each way of running the app registers as - one per face. */
const INSTANCE_KEY_OF: Readonly<Record<View, string>> = {
  terminal: RUNTIME_INSTANCE_KEY.CLI,
  none: RUNTIME_INSTANCE_KEY.CLI,
  browser: RUNTIME_INSTANCE_KEY.WEB,
  parent: RUNTIME_INSTANCE_KEY.DESKTOP,
};

/**
 * Runs the app in this process - its services, its Eywaria connection, the control socket and the
 * web face - until Ctrl+C. Nothing outlives it.
 *
 * What it is watched with is `--view`: `terminal` redraws the state in place on every change;
 * `browser` (what `--web` runs) prints a one-time link that opens the web face signed in (nothing
 * is opened for the person - a window appearing unasked is a surprise, and on a server there is
 * none to open); `none` prints where it listens and stays quiet; `parent` is the desktop window's
 * child: it hands its address and token to the shell that started it as one stdout line, and stops
 * when the shell closes its stdin - which happens when the window closes, or the shell dies.
 */
export const startCommand: CommandSpec<CliServices> = {
  name: 'start',
  summary: 'run the app here until Ctrl+C, serving the web face',
  options: {
    view: {
      type: 'string',
      choices: VIEWS,
      description:
        'how to watch it: terminal (default at a terminal), browser, none, parent (the window)',
    },
    host: { type: 'string', placeholder: 'address', description: 'listen here (control.host)' },
    port: {
      type: 'string',
      placeholder: 'port',
      description: 'listen on this port (control.port); 0 takes a free one',
    },
    expose: {
      type: 'boolean',
      description: 'allow a --host beyond loopback; the token is still required',
    },
    'allow-origin': {
      type: 'string',
      multiple: true,
      placeholder: 'origin',
      description: 'a development server proxying to this process whose pages may sign in',
    },
  },
  examples: [
    { command: 'start', description: 'run it here, watching it redraw' },
    { command: 'start --view browser', description: 'run it and print a link to its web face' },
  ],
  async run(ctx, args) {
    const view = (args.string('view') ?? (ctx.terminal.stdout.isTTY ? 'terminal' : 'none')) as View;
    const port = args.number('port', { min: 0, max: 65535, integer: true });
    const host = args.string('host');
    const app = await startEywariaTplMfip({
      workspaceRoot: ctx.services.workspaceRoot,
      flags: {
        control: {
          ...(host === undefined ? {} : { host }),
          ...(port === undefined ? {} : { port }),
        },
      },
      instanceKey: INSTANCE_KEY_OF[view],
      exposeBeyondLoopback: args.flag('expose'),
      allowedOrigins: args.strings('allow-origin'),
    });
    const stopOnSignal = (): void => void app.stop();
    process.once('SIGINT', stopOnSignal);
    process.once('SIGTERM', stopOnSignal);
    ctx.signal.addEventListener('abort', stopOnSignal, { once: true });

    const state = await app.control.status();
    if (view === 'terminal') {
      await watchRuntime(app.control, process.stdout, APP_INFO.name, app.stopped);
    } else {
      ctx.out.note(`listening on ${state.webUrl} (pid ${state.pid})`);
      if (view === 'browser') ctx.out.line(app.browserLink());
      if (view === 'parent' && app.endpoint) {
        handOffToOwner({ ...app.endpoint });
        void whenOwnerLeaves().then(stopOnSignal);
      }
      await app.stopped;
    }
    process.off('SIGINT', stopOnSignal);
    process.off('SIGTERM', stopOnSignal);
    ctx.out.note('stopped');
  },
};
