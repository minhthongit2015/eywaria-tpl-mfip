import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { connectRuntime, type AppHost } from '@eywaria-tpl-mfip/app';

/** What the shell's `runtime_connection` command answers. */
interface RuntimeConnectionAnswer {
  readonly url: string;
  readonly token: string;
}

/**
 * The window's way to its runtime: the Rust shell runs it as a child it owns - started on the first
 * connect, and again when the one before exited - and hands over the address and token the child
 * handed it, which the webview presents on the control socket. The token lives only in this
 * window's processes, and the runtime ends with the window.
 */
export const desktopAppHost: AppHost = {
  delivery: 'desktop',
  connectStartsRuntime: true,
  async connect() {
    const answer = await invoke<RuntimeConnectionAnswer>('runtime_connection');
    return connectRuntime(answer.url, answer.token);
  },
  async revealWindow() {
    const window = getCurrentWindow();
    await window.show();
    await window.setFocus();
  },
};
