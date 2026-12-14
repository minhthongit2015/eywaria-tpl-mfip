import {
  controlHostAnswers,
  openDevelopmentControlSession,
  redeemControlTicket,
} from '@eywaria/control-endpoint';
import { connectRuntime, type AppHost } from '@eywaria-tpl-mfip/app';

const TICKET = /(?:^|&)ticket=([\w-]+)/;

/**
 * The browser's way to the runtime: the page was opened with a one-time `#ticket=...` (printed by
 * `--web`, which is `start --view browser`), which it redeems for a session cookie and drops from the
 * address bar, so a reload or a copied URL carries no secret. Every connect after that - a
 * reconnect, a reload - rides the cookie, which the runtime signed with a key the app keeps in its home,
 * so it holds when the app is started again too. The socket is on the origin that served the page.
 *
 * Under the development server a page with no ticket asks that server for its session instead
 * (`vite.config.ts`), on every connect, so a page opened any way at all, or left open across a
 * restart of `pnpm dev`, reaches the runtime.
 */
export const webAppHost: AppHost = {
  delivery: 'browser',
  connectStartsRuntime: false,
  async connect() {
    const ticket = TICKET.exec(location.hash.slice(1))?.[1];
    if (ticket !== undefined) {
      history.replaceState(null, '', location.pathname + location.search);
      await redeemControlTicket(ticket);
    } else if (import.meta.env.DEV) {
      await openDevelopmentControlSession();
    }
    const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
    try {
      return await connectRuntime(`${scheme}//${location.host}/control`);
    } catch {
      // A browser socket says only that it closed. Whether the runtime answers at all tells the two
      // causes apart: down (this page keeps its session for when it is back) or no session here.
      const answers = await controlHostAnswers();
      throw new Error(
        import.meta.env.DEV
          ? answers
            ? 'The app is running but does not admit this page. It admits the development page only when the `dev` script started it: stop it and start `dev` (in devhub, or `pnpm dev`).'
            : 'The app is not running. Start the `dev` script (in devhub, or `pnpm dev`); this page connects when you return to it, or with Retry.'
          : answers
            ? 'This page has no session with the runtime. Start the app with --web and use the link it prints.'
            : 'The app is not running. Start it again with --web; this page keeps its session and reconnects when you return to it, or with Retry.',
      );
    }
  },
  revealWindow: async () => undefined,
};
