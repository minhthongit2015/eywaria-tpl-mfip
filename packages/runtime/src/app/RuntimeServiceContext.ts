import type { AppHome } from '@eywaria-libs/app-platform/home';
import type { EywariaTplMfipControl, RuntimeStateStore } from '@eywaria-tpl-mfip/core';
import type { EywariaTplMfipSettings } from '../settings/EywariaTplMfipSettings';
import type { ToolchainService } from '../toolchains/ToolchainService';

/** What every service of the runtime is given: the state it writes to and what it may read. */
export interface RuntimeServiceContext {
  readonly home: AppHome;
  readonly settings: EywariaTplMfipSettings;
  readonly store: RuntimeStateStore;
  readonly toolchains: ToolchainService;
  /** The runtime's own control - what the eywarian's api answers from. */
  readonly control: EywariaTplMfipControl;
  /** Which instance of the app's eywarian this process is (`RUNTIME_INSTANCE_KEY`). */
  readonly instanceKey: string;
}
