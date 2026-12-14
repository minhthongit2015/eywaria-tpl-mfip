import type { AppHome } from '@eywaria-libs/app-platform/home';
import type { EywariaTplMfipControl, RuntimeStateStore } from '@eywaria-tpl-mfip/core';
import type { EywariaTplMfipSettings } from '../settings/EywariaTplMfipSettings';
import type { ToolchainService } from '../toolchains/ToolchainService';

/** The parts every runtime has, whether it serves the faces or answers one command. */
export interface AssembledEywariaTplMfip {
  readonly home: AppHome;
  readonly settings: EywariaTplMfipSettings;
  readonly store: RuntimeStateStore;
  readonly toolchains: ToolchainService;
  readonly control: EywariaTplMfipControl;
  readonly stopped: Promise<void>;
  /** Stops it once: runs `onStop`'s steps, then resolves `stopped`. */
  stop(): Promise<void>;
  /** Adds a step `stop` runs, last added first. */
  onStop(step: () => Promise<void> | void): void;
}
