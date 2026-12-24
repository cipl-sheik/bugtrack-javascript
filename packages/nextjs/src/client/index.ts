// import/export got a false positive, and affects most of our index barrel files
// can be removed once following issue is fixed: https://github.com/import-js/eslint-plugin-import/issues/703
/* eslint-disable import/export */
import type { BrowserTunnelOptions, Client, EventProcessor, Integration } from '@bugtrack/core';
import {
  applyBrowserTunnelDefaults,
  _INTERNAL_captureOptionsSetByUser,
  applySdkMetadata,
  consoleSandbox,
  getGlobalScope,
  GLOBAL_OBJ,
} from '@bugtrack/core';
import type { BrowserOptions } from '@bugtrack/react';
import { getDefaultIntegrations as getReactDefaultIntegrations, init as reactInit } from '@bugtrack/react';
import { DEBUG_BUILD } from '../common/debug-build';
import { devErrorSymbolicationEventProcessor } from '../common/devErrorSymbolicationEventProcessor';
import { getClientVercelEnv } from '../common/getVercelEnv';
import { isRedirectNavigationError } from '../common/nextNavigationErrorUtils';
import { getInjectedBasePath } from '../common/utils/basePath';
import { browserTracingIntegration } from './browserTracingIntegration';
import { nextjsClientStackFrameNormalizationIntegration } from './clientNormalizationIntegration';
import { getServerTimingRelease } from './release';
import { createNextRouteProvider } from './routing/routeProvider';
import { applyTunnelRouteOption } from './tunnelRoute';
import { tagTurbopackRuntime } from './turbopackRuntimeMetadata';

export * from '@bugtrack/react';
export * from '../common';
export { captureUnderscoreErrorException } from '../common/pages-router-instrumentation/_error';

export { browserTracingIntegration } from './browserTracingIntegration';
export { captureRouterTransitionStart } from './routing/appRouterRoutingInstrumentation';

const globalWithInjectedValues = GLOBAL_OBJ as typeof GLOBAL_OBJ & {
  _bugtrackRewriteFramesAssetPrefixPath: string;
  _bugtrackAssetPrefix?: string;
  _bugtrackRelease?: string;
  _bugtrackNextJsVersion?: string;
  _experimentalThirdPartyOriginStackFrames?: string;
};

// Treeshakable guard to remove all code related to tracing
declare const __BUGTRACK_TRACING__: boolean;

/** Inits the BugTrack NextJS SDK on the browser with the React SDK. */
export function init(userOptions: BrowserOptions): Client | undefined {
  const options = _INTERNAL_captureOptionsSetByUser(userOptions);

  if (!DEBUG_BUILD && options.debug) {
    consoleSandbox(() => {
      // TODO(v12): Remove the `webpack.treeshake` mention together with that option
      console.warn(
        '[@bugtrack/nextjs] You have enabled `debug: true`, but BugTrack debug logging was removed from your bundle (likely via `bundleSizeOptimizations.excludeDebugStatements: true` or `webpack.treeshake.removeDebugLogging: true`). Set that option to `false` to see BugTrack debug output.',
      );
    });
  }

  const opts = {
    environment: options.environment || process.env.BUGTRACK_ENVIRONMENT || getClientVercelEnv() || process.env.NODE_ENV,
    defaultIntegrations: getDefaultIntegrations(options),
    release: process.env._bugtrackRelease || globalWithInjectedValues._bugtrackRelease || getServerTimingRelease(),
    // Both route manifests are injected at build time, so route parameterization works from `init` on,
    // including for the pageload span and with tracing disabled.
    routeProvider: createNextRouteProvider(),
    ...options,
  } satisfies BrowserOptions;

  // Turbopack cannot set `__BUGTRACK_TRACING__` for the client only, so without this, manual spans would still be sent.
  if (process.env._bugtrackTracing === 'false') {
    delete opts.tracesSampleRate;
    delete opts.tracesSampler;
  }

  applyTunnelRouteOption(opts);
  // The managed tunnel is served under the app's `basePath` and `trailingSlash`, like every other route. Options the
  // user set win.
  const tunnelDefaults: BrowserTunnelOptions = { basePath: getInjectedBasePath() };
  if (process.env._bugtrackTrailingSlash) {
    tunnelDefaults.trailingSlash = true;
  }
  opts.tunnel = applyBrowserTunnelDefaults(opts.tunnel, tunnelDefaults);
  applySdkMetadata(opts, 'nextjs', ['nextjs', 'react']);
  const nextJsVersion = globalWithInjectedValues._bugtrackNextJsVersion;
  if (nextJsVersion) {
    opts._metadata = {
      ...opts._metadata,
      frameworks: { ...opts._metadata?.frameworks, next: nextJsVersion },
    };
  }

  opts.ignoreSpans = [
    ...(opts.ignoreSpans || []),
    // we filter out segment spans for /404 pages (exact match, so a string match isn't safe)
    /^\/404$/,
  ];

  const client = reactInit(opts);

  const filterNextRedirectError: EventProcessor = (event, hint) =>
    isRedirectNavigationError(hint?.originalException) || event.exception?.values?.[0]?.value === 'NEXT_REDIRECT'
      ? null
      : event;
  filterNextRedirectError.id = 'NextRedirectErrorFilter';
  client?.addEventProcessor(filterNextRedirectError);

  if (process.env.NODE_ENV === 'development') {
    client?.addEventProcessor(devErrorSymbolicationEventProcessor);
  }

  try {
    // @ts-expect-error `process.turbopack` is a magic string that will be replaced by Next.js
    if (process.turbopack) {
      getGlobalScope().setTag('turbopack', true);
      tagTurbopackRuntime();
    }
  } catch {
    // Noop
    // The statement above can throw because process is not defined on the client
  }

  return client;
}

function getDefaultIntegrations(options: BrowserOptions): Integration[] {
  const customDefaultIntegrations = getReactDefaultIntegrations(options);
  // This evaluates to true unless __BUGTRACK_TRACING__ is text-replaced with "false",
  // in which case everything inside will get tree-shaken away.
  // Turbopack only folds the `typeof` check while minifying, too late to also drop the integrations
  // `browserTracingIntegration` adds, such as fetch tracing and span streaming. It folds `_bugtrackTracing` earlier.
  if (process.env._bugtrackTracing !== 'false' && (typeof __BUGTRACK_TRACING__ === 'undefined' || __BUGTRACK_TRACING__)) {
    customDefaultIntegrations.push(browserTracingIntegration());
  }

  // These values are injected at build time, based on the output directory specified in the build config. Though a default
  // is set there, we set it here as well, just in case something has gone wrong with the injection.
  const rewriteFramesAssetPrefixPath =
    process.env._bugtrackRewriteFramesAssetPrefixPath ||
    globalWithInjectedValues._bugtrackRewriteFramesAssetPrefixPath ||
    '';
  const assetPrefix = process.env._bugtrackAssetPrefix || globalWithInjectedValues._bugtrackAssetPrefix;
  const basePath = getInjectedBasePath();
  const experimentalThirdPartyOriginStackFrames =
    process.env._experimentalThirdPartyOriginStackFrames === 'true' ||
    globalWithInjectedValues._experimentalThirdPartyOriginStackFrames === 'true';
  customDefaultIntegrations.push(
    nextjsClientStackFrameNormalizationIntegration({
      assetPrefix,
      basePath,
      rewriteFramesAssetPrefixPath,
      experimentalThirdPartyOriginStackFrames,
    }),
  );

  return customDefaultIntegrations;
}
