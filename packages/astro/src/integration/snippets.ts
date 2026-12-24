import * as path from 'path';
import type { BugTrackOptions } from './types';
import { resolveExcludeTracing, stringifyForCodeInjection } from '@bugtrack/core';

/**
 * Creates a snippet that imports a BugTrack.init file.
 */
export function buildSdkInitFileImportSnippet(filePath: string): string {
  return `import "${pathToPosix(filePath)}";`;
}

/**
 * Creates a snippet that initializes BugTrack on the client by choosing
 * default options.
 */
export function buildClientSnippet(options: BugTrackOptions, releaseFromGlobal = false): string {
  return `import * as BugTrack from "@bugtrack/astro";

BugTrack.init({
  ${buildCommonInitOptions(options, releaseFromGlobal)}
  integrations: [${buildClientIntegrations(options)}],
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});`;
}

/**
 * Creates a snippet that initializes BugTrack on the server by choosing
 * default options.
 */
export function buildServerSnippet(options: BugTrackOptions): string {
  return `import * as BugTrack from "@bugtrack/astro";

BugTrack.init({
  ${buildCommonInitOptions(options)}
});`;
}

// With `releaseFromGlobal`, the SDK reads the release from the global the page HTML sets. Writing it here would put
// it into a content-hashed chunk.
const buildCommonInitOptions = (options: BugTrackOptions, releaseFromGlobal = false): string => {
  const release = options.release?.name
    ? stringifyForCodeInjection(options.release.name)
    : 'import.meta.env.PUBLIC_VERCEL_GIT_COMMIT_SHA';

  return `dsn: import.meta.env.PUBLIC_BUGTRACK_DSN,
  debug: ${options.debug ? true : false},
  environment: import.meta.env.PUBLIC_VERCEL_ENV,${releaseFromGlobal ? '' : `\n  release: ${release},`}
  tracesSampleRate: 1.0,`;
};

/**
 * We don't include the `BrowserTracing` integration if `bundleSizeOptimizations.excludeTracing` is set.
 * The `Replay` integration, however, is always included with default sample rates in the generated snippet.
 */
const buildClientIntegrations = (options: BugTrackOptions): string => {
  const integrations: string[] = [];

  if (!resolveExcludeTracing(options.bundleSizeOptimizations?.excludeTracing).client) {
    integrations.push('BugTrack.browserTracingIntegration()');
  }

  integrations.push('BugTrack.replayIntegration()');

  return integrations.join(', ');
};

function pathToPosix(originalPath: string): string {
  return originalPath.split(path.sep).join(path.posix.sep);
}
