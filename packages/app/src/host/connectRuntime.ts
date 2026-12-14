import { connectControlEndpoint } from '@eywaria/control-endpoint';
import type { EywariaTplMfipControl } from '@eywaria-tpl-mfip/core';
import type { RuntimeConnection } from './RuntimeConnection';

/**
 * The line both deliveries open: the runtime's control socket, with the token where the delivery has
 * one (the desktop shell) and the session cookie where it does not (the browser).
 */
export async function connectRuntime(url: string, token?: string): Promise<RuntimeConnection> {
  const connection = await connectControlEndpoint<EywariaTplMfipControl>({
    url,
    ...(token === undefined ? {} : { token }),
  });
  return {
    control: connection.remote,
    onClosed: (listener) => connection.onClosed(listener),
    close: () => connection.close(),
  };
}
