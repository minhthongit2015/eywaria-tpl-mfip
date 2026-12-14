import type { EywariaTplMfip, EywariaTplMfipEndpoint } from '@eywaria-tpl-mfip/runtime';

/** Where a started runtime serves its faces; a test that reaches it over the socket needs one. */
export function endpointOf(app: EywariaTplMfip): EywariaTplMfipEndpoint {
  if (!app.endpoint) throw new Error('this runtime serves no face - it was opened, not started');
  return app.endpoint;
}
