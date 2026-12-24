/**
 * Local BugTrack names for the published CLI package currently installed through the
 * workspace alias.
 */
import createCliSdk, * as cliModule from 'bugtrack';

export type BugTrackCliOptions = NonNullable<Parameters<typeof createCliSdk>[0]>;
export type BugTrackCliSdk = ReturnType<typeof createCliSdk>;

function resolveCliFactory(): typeof createCliSdk {
  const named = (cliModule as { createBugTrackSDK?: typeof createCliSdk }).createBugTrackSDK;
  return typeof named === 'function' ? named : createCliSdk;
}

export function createBugTrackSDK(options?: BugTrackCliOptions): BugTrackCliSdk {
  return resolveCliFactory()(options);
}
