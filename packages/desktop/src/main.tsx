import { mountApp } from '@eywaria-tpl-mfip/app';
import { desktopAppHost } from './desktopAppHost';

/** The desktop delivery, in full: the same product, reaching the runtime through the Rust shell. */
mountApp(desktopAppHost);
