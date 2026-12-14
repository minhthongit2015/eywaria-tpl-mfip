import type { ToolchainState } from '@eywaria-tpl-mfip/core';

/** The toolchains the runtime needs: where each stands, and installing the one that is missing. */
export interface ToolchainService {
  /** Looks every declared toolchain up on the machine, installing nothing. */
  survey(): Promise<void>;
  list(): readonly ToolchainState[];
  ensure(id: string): Promise<ToolchainState>;
}
