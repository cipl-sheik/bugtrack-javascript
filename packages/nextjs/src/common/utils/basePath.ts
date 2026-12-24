import { GLOBAL_OBJ } from '@bugtrack/core';

const globalWithInjectedValues = GLOBAL_OBJ as typeof GLOBAL_OBJ & {
  _bugtrackBasePath?: string;
};

/**
 * The app's `basePath`, which `withBugTrackConfig` injects. The client bundle reads it from `env`. On the server,
 * `@bugtrack/nextjs` is external, so `env` isn't inlined there and it reads the injected global instead.
 */
export function getInjectedBasePath(): string | undefined {
  return process.env._bugtrackBasePath || globalWithInjectedValues._bugtrackBasePath;
}
