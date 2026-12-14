import type { RuntimeState } from '../state/RuntimeState';

/** Told the runtime's state after every change. */
export type RuntimeChangeListener = (state: RuntimeState) => void;
