import { NODE_TOOLCHAIN, type ToolchainSpec } from '@eywaria-libs/app-platform/toolchain';

/**
 * The runtimes and tools the runtime runs things with - the one place a toolchain is declared.
 *
 * Node is the runtime the runtime itself runs on (so it is found at once, `present` in the
 * provisioner); add `BUN_TOOLCHAIN`, or a spec of the product's own (an agent's npm-published CLI),
 * and the CLI's `toolchains` commands and the Toolchains page list it with no further change.
 */
export const EYWARIA_TPL_MFIP_TOOLCHAINS: readonly ToolchainSpec[] = [NODE_TOOLCHAIN];
