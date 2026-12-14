/**
 * The exit codes this CLI adds above cli-kit's own (`0` ok, `1` a fault, `2` usage, `130`
 * cancelled), so a script tells one outcome from another without reading a sentence. The number is
 * the one the daemon variant (`multi-face-app/default`) uses for the same outcome; its `3` (no
 * daemon runs) and `5` (the service manager refused) have no counterpart here.
 */
export const EYWARIA_TPL_MFIP_EXIT_CODE = Object.freeze({
  /** The runtime understood the request and refused it; stderr says why and what to do. */
  REFUSED: 4,
} as const);
