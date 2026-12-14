import { resolveAppHome } from '@eywaria-libs/app-platform/home';
import { defineEywarianViteConfig } from '@eywaria-libs/eywarian-vite';
import { controlSessionDevelopment } from '@eywaria/control-endpoint/vite';
import {
  CONTROL_SESSION_COOKIE,
  CONTROL_SESSION_KEY_FILE,
} from '@eywaria-tpl-mfip/core/control-session';
import { APP_INFO } from '@eywaria-tpl-mfip/core/info';
import { mergeConfig } from 'vite';

/** The runtime in development: `pnpm dev` listens here (`control.port`, `ports.json`). */
const RUNTIME = '127.0.0.1:4470';

/**
 * The browser face. In production the runtime serves `dist/` itself, so the page, the session
 * route and the control socket share one origin. In development this server (4473, the fourth port
 * of the template's block) stands in for that origin: it proxies the two runtime routes, so the
 * cookie the session route sets is this origin's, and the runtime admits it because `pnpm dev`
 * starts it with `--allow-origin http://localhost:4473`.
 *
 * It also opens the page's session itself (`controlSessionDevelopment`): signed with the key the
 * app keeps in its home, the one every process of it signs with, handed only to a page this server
 * served. So http://localhost:4473/ works however it is opened - devhub's open button, a bookmark, a
 * reload in a new tab - before or after `pnpm dev` starts, with no `#ticket=` from its output. Only
 * under `vite serve`: the built page the runtime serves still needs a ticket.
 */
export default mergeConfig(
  defineEywarianViteConfig({
    port: 4473,
    open: false,
  }),
  {
    plugins: [
      controlSessionDevelopment({
        cookieName: CONTROL_SESSION_COOKIE,
        sessionKeyFile: resolveAppHome(APP_INFO.id).path(CONTROL_SESSION_KEY_FILE),
      }),
    ],
    server: {
      proxy: {
        '/control': { target: `ws://${RUNTIME}`, ws: true },
        '/session': { target: `http://${RUNTIME}` },
      },
    },
  },
);
