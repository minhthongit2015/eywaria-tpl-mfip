import type { RuntimeStateStore } from '@eywaria-tpl-mfip/core';
import type { EywariaTplMfipSettings } from '../settings/EywariaTplMfipSettings';
import type { ToolchainService } from '../toolchains/ToolchainService';

/** What the runtime's control answers from. */
export interface EywariaTplMfipControlParts {
  readonly store: RuntimeStateStore;
  readonly settings: EywariaTplMfipSettings;
  readonly toolchains: ToolchainService;
  /** The toolchains' first survey, started on the first call and shared by every later one. */
  readonly surveyed: () => Promise<void>;
  readonly browserLink: () => string;
  /** Stops the runtime; called after the face that asked has had its answer. */
  readonly stop: () => Promise<void>;
}
