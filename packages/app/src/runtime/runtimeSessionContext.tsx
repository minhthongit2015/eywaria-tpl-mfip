import { createContext, onCleanup, useContext, type JSX } from 'solid-js';
import { useAppHost } from '../host/appHostContext';
import { createRuntimeSession } from './createRuntimeSession';
import type { RuntimeSession } from './RuntimeSession';

const RuntimeSessionContext = createContext<RuntimeSession>();

/**
 * Opens one line to the runtime for the whole app, so every page shares one state and one
 * subscription instead of each opening its own.
 */
export function RuntimeSessionProvider(props: { children: JSX.Element }): JSX.Element {
  const session = createRuntimeSession(useAppHost());
  onCleanup(() => session.dispose());
  return (
    <RuntimeSessionContext.Provider value={session}>
      {props.children}
    </RuntimeSessionContext.Provider>
  );
}

export function useRuntimeSession(): RuntimeSession {
  const session = useContext(RuntimeSessionContext);
  if (!session) throw new Error('useRuntimeSession is called outside RuntimeSessionProvider');
  return session;
}
