/**
 * What this app is called, everywhere it says so.
 *
 * `id` is the app id and the eywarian id at once: the folder `~/.eywaria/<id>/`, the prefix of
 * its environment settings, and the id it registers with Eywaria under. The scaffolder rewrites it
 * to the project's name.
 */
export const APP_INFO = Object.freeze({
  id: 'eywaria-tpl-mfip',
  name: 'Multi-face app',
  description:
    'An app on this machine, connected to Eywaria while it runs, with three faces: a desktop window, a CLI and a browser view.',
  version: '1.0.0',
});
