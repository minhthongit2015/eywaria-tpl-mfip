import { Match, Switch, type Accessor, type JSX } from 'solid-js';
import { ErrorState, LoadingState } from '@eywaria-libs/ui-library';
import type { RuntimeState, EywariaTplMfipControl } from '@eywaria-tpl-mfip/core';
import { RUNTIME_LINK_STATUS } from '../runtime/RUNTIME_LINK_STATUS';
import { useRuntimeSession } from '../runtime/runtimeSessionContext';

/**
 * Renders its children with the runtime's state and control once the line is open, and in its place
 * the state of the line: connecting, closed (the runtime stopped), or failed with the reason and a
 * way to try again. Every page that shows the runtime goes through it, so none draws a half state.
 *
 * The state is handed over as an accessor, read where it is drawn: the page is built once, and each
 * `changed` the runtime announces moves exactly the parts that read what changed.
 */
export function RuntimeGate(props: {
  children: (state: Accessor<RuntimeState>, control: EywariaTplMfipControl) => JSX.Element;
}): JSX.Element {
  const session = useRuntimeSession();
  const state = (): RuntimeState => session.state() as RuntimeState;
  return (
    <Switch>
      <Match when={session.link() === RUNTIME_LINK_STATUS.CONNECTING}>
        <LoadingState label="Reaching the runtime" />
      </Match>
      <Match when={session.link() === RUNTIME_LINK_STATUS.FAILED}>
        <ErrorState
          message={session.error() ?? 'The runtime did not answer.'}
          onRetry={() => session.reconnect()}
        />
      </Match>
      <Match when={session.link() === RUNTIME_LINK_STATUS.CLOSED}>
        <ErrorState
          message={
            session.reconnectsOnReturn
              ? 'The app has stopped. Start it again with --web; this page reconnects when you come back to it, or with Retry.'
              : 'The app’s runtime has stopped. Retry starts it again.'
          }
          onRetry={() => session.reconnect()}
        />
      </Match>
      <Match when={session.state() !== undefined && session.control()}>
        {(control) => props.children(state, control())}
      </Match>
    </Switch>
  );
}
