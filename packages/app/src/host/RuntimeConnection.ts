import type { EywariaTplMfipControl } from '@eywaria-tpl-mfip/core';

/** An open line to the runtime. */
export interface RuntimeConnection {
  readonly control: EywariaTplMfipControl;
  /** Called once, when the line closes - the runtime stopped, or `close()`. */
  onClosed(listener: () => void): () => void;
  close(): void;
}
