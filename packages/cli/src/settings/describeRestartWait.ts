import type { SettingView } from '@eywaria-tpl-mfip/core';

/**
 * The line a write adds when the app reads the key only when it starts (`requiresRestart`): the
 * new value is saved, and a window or web face of the app that is already open goes on with the
 * old one until it starts again. This CLI opens a runtime of its own, so it cannot see whether one
 * is open, and says it whenever the key waits. Nothing for a key read live.
 */
export function describeRestartWait(change: {
  readonly path: string;
  readonly now: SettingView;
  readonly running: boolean;
}): readonly string[] {
  if (change.now.requiresRestart !== true || !change.running) return [];
  return [`An open app reads ${change.path} only when it starts: restart it to use the new value.`];
}
