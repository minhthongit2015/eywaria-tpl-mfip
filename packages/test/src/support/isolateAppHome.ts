import { temporaryAppHomePath } from '@eywaria-libs/app-platform/testing';

/**
 * Gives this suite's process a home of its own. Suites run in parallel processes and a runtime
 * writes its settings and toolchains there, so a suite sharing another's home would read its
 * settings - every suite that opens a runtime calls this first.
 */
export function isolateAppHome(label: string): string {
  const home = temporaryAppHomePath(label);
  process.env['EYWARIA_HOME'] = home;
  return home;
}
