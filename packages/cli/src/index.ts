/**
 * The CLI as a library - for the test package and for an app that embeds its commands. The
 * program itself is `main.ts`, which applies the launch rule and runs `createEywariaTplMfipCli()`.
 */
export type { CliServices } from './CliServices';
export * from './commands/index';
export { createEywariaTplMfipCli } from './createEywariaTplMfipCli';
export * from './exit/index';
export * from './runtime/index';
export * from './settings/index';
export * from './view/index';
