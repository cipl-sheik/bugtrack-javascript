// PUBLIC APIS

import type { StackParser } from '@bugtrack/core';
import { createStackParser, GLOBAL_OBJ } from '@bugtrack/core';
import { _INTERNAL_getReleaseFromCommitEnv as getReleaseFromCommitEnv, nodeStackLineParser } from '@bugtrack/core/server';
import { createGetModuleFromFilename } from '@bugtrack/server-utils';

/**
 * Returns a release dynamically from environment variables.
 */
export function getBugTrackRelease(fallback?: string): string | undefined {
  // Always read first as BugTrack takes this as precedence
  if (process.env.BUGTRACK_RELEASE) {
    return process.env.BUGTRACK_RELEASE;
  }

  // This supports the variable that bugtrack-webpack-plugin injects
  if (GLOBAL_OBJ.BUGTRACK_RELEASE?.id) {
    return GLOBAL_OBJ.BUGTRACK_RELEASE.id;
  }

  return getReleaseFromCommitEnv() || fallback;
}

/** Node.js stack parser */
export const defaultStackParser = /* @__PURE__ */ ((): StackParser =>
  createStackParser(/* @__PURE__ */ nodeStackLineParser(createGetModuleFromFilename())))();
