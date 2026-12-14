import type { RuntimeService } from './RuntimeService';
import type { EywariaTplMfipOptions } from './EywariaTplMfipOptions';

/** How a runtime that serves the faces is started: the options of `openEywariaTplMfip`, and these. */
export interface StartEywariaTplMfipOptions extends EywariaTplMfipOptions {
  /**
   * Which instance of the app's standalone eywarian this process is: the face holding it
   * (`RUNTIME_INSTANCE_KEY`). Two faces running at once are two instances, never one taking the
   * other over. Default: `cli`.
   */
  readonly instanceKey?: string;
  /** Required to listen beyond loopback; the token is still required there. */
  readonly exposeBeyondLoopback?: boolean;
  /** The built web face it serves at `/`. Default: found beside the running bundle or in the project. */
  readonly webRoot?: string;
  /** Development servers that proxy to this runtime, whose pages may hold a session. */
  readonly allowedOrigins?: readonly string[];
  /** Default: `composeRuntimeServices()`. */
  readonly services?: readonly RuntimeService[];
}
