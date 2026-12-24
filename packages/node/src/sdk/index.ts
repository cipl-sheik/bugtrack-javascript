import type { Integration, Options } from '@bugtrack/core';
import {
  _INTERNAL_captureOptionsSetByUser,
  applySdkMetadata,
  consoleSandbox,
  conversationIdIntegration,
  debug,
  dedupeIntegration,
  envToBool,
  eventFiltersIntegration,
  functionToStringIntegration,
  getCurrentScope,
  getIntegrationsToSetup,
  hasSpansEnabled,
  linkedErrorsIntegration,
  propagationContextFromHeaders,
  requestDataIntegration,
  stackParserFromStackParserOptions,
  warnIfClientIsActive,
  dsnFromBugTrackEnv,
} from '@bugtrack/core';
import { isMainThread, parentPort } from 'node:worker_threads';
import { detectOrchestrionSetup, getErrorIntegrations, getTracingIntegrations } from '@bugtrack/server-utils';
import { DEBUG_BUILD } from '../debug-build';
import { awsLambdaWebIntegration } from '../integrations/awsLambdaWeb';
import { childProcessIntegration } from '../integrations/childProcess';
import { consoleIntegration } from '../integrations/console';
import { nodeContextIntegration } from '../integrations/context';
import { contextLinesIntegration } from '../integrations/contextlines';
import { httpIntegration } from '../integrations/http';
import { localVariablesIntegration } from '../integrations/local-variables';
import { modulesIntegration } from '../integrations/modules';
import { nativeNodeFetchIntegration } from '../integrations/node-fetch';
import { onUncaughtExceptionIntegration } from '../integrations/onuncaughtexception';
import { onUnhandledRejectionIntegration } from '../integrations/onunhandledrejection';
import { processSessionIntegration } from '../integrations/processSession';
import { INTEGRATION_NAME as SPOTLIGHT_INTEGRATION_NAME, spotlightIntegration } from '../integrations/spotlight';
import { systemErrorIntegration } from '../integrations/systemError';
import { workerThreadsIntegration } from '../integrations/workerThreads';
import { makeNodeTransport } from '../transports';
import type { NodeClientOptions, NodeOptions } from '../types';
import { getEntryPointType } from '../utils/entry-point';
import { getSpotlightConfig } from '../utils/spotlight';
import { defaultStackParser, getBugTrackRelease } from './api';
import { NodeClient } from './client';
import { initOpenTelemetry } from './initOtel';
import { setupVercelKeepAlive } from './vercel';

/**
 * Get the base default integrations shared by all Node SDK default-integration sets.
 */
function getBaseDefaultIntegrations(): Integration[] {
  return [
    // Common
    eventFiltersIntegration(),
    functionToStringIntegration(),
    linkedErrorsIntegration(),
    dedupeIntegration(),
    requestDataIntegration(),
    systemErrorIntegration(),
    conversationIdIntegration(),
    // Native Wrappers
    consoleIntegration(),
    httpIntegration(),
    nativeNodeFetchIntegration(),
    // Global Handlers
    onUncaughtExceptionIntegration(),
    onUnhandledRejectionIntegration(),
    // Event Info
    contextLinesIntegration(),
    localVariablesIntegration(),
    awsLambdaWebIntegration(),
    nodeContextIntegration(),
    childProcessIntegration(),
    workerThreadsIntegration(),
    processSessionIntegration(),
    modulesIntegration(),
    // Framework-level integrations
    ...getErrorIntegrations(),
  ];
}

/**
 * Get default integrations, excluding performance.
 */
export function getDefaultIntegrationsWithoutPerformance(): Integration[] {
  return getBaseDefaultIntegrations();
}

/** Get the default integrations for the Node SDK. */
export function getDefaultIntegrations(options: Options): Integration[] {
  return [
    ...getDefaultIntegrationsWithoutPerformance(),
    // We only add tracing-only integrations if tracing is enabled
    ...(hasSpansEnabled(options) ? getTracingIntegrations() : []),
  ];
}

/**
 * Initialize BugTrack for Node.
 */
export function init(options: NodeOptions | undefined = {}): NodeClient | undefined {
  return _init(options, getDefaultIntegrations);
}

/**
 * Initialize BugTrack for Node, without any integrations added by default.
 */
export function initWithoutDefaultIntegrations(options: NodeOptions | undefined = {}): NodeClient | undefined {
  return _init(options, () => []);
}

/**
 * Internal initialization function.
 */
function _init(
  userOptions: NodeOptions | undefined = {},
  getDefaultIntegrationsImpl: (options: Options) => Integration[],
): NodeClient | undefined {
  // Node re-runs `--require` preloads (though not `--import` ones) on the module loader thread it
  // spawns for `Module.register()`, which `init()` itself triggers (channel injection, the ESM
  // loader hook). So a `--require`d instrument file re-enters `init()` there, on a thread that
  // never runs app code. It is recognizable as the only thread without a `parentPort`:
  // user-created workers always have one and are legitimately instrumented.
  if (!isMainThread && !parentPort) {
    return undefined;
  }

  if (getEntryPointType() === 'require') {
    consoleSandbox(() => {
      console.warn(
        '[BugTrack] Initializing the SDK via the Node `--require` flag is no longer supported, because Node re-runs `--require` preloads on its module loader thread. Use `--import` instead: `node --import ./instrument.js app.js`',
      );
    });
  }

  const options = _INTERNAL_captureOptionsSetByUser(userOptions);
  applySdkMetadata(options, 'node');

  // Enable debug logging before the client is created, so failure modes during setup (e.g. the
  // channel-injection registration finding no available Node hook API, or dep-resolution errors)
  // actually surface. `getClientOptions` resolves `debug` the same way for the client; resolving it
  // here as well keeps the two in agreement.
  if (envToBool(options.debug ?? process.env.BUGTRACK_DEBUG)) {
    if (DEBUG_BUILD) {
      debug.enable();
    } else {
      // use `console.warn` rather than `debug.warn` since non-debug bundles have all `debug.x` statements stripped
      consoleSandbox(() => {
        console.warn('[BugTrack] Cannot initialize SDK with `debug` option using a non-debug bundle.');
      });
    }
  }

  // Resolve the tracing-affecting options (e.g. `BUGTRACK_TRACES_SAMPLE_RATE`) up front so that
  // default-integration selection sees the final values. Without this, enabling tracing purely via
  // env would leave `hasSpansEnabled` false at this point and skip the performance integrations.
  // `getClientOptions` resolves the remaining options later.
  const optionsWithResolvedTracing = {
    ...options,
    tracesSampleRate: getTracesSampleRate(options.tracesSampleRate),
  };

  // Only use Node SDK defaults if none provided.
  const defaultIntegrations = options.defaultIntegrations ?? getDefaultIntegrationsImpl(optionsWithResolvedTracing);

  const clientOptions = getClientOptions({ ...options, defaultIntegrations }, getDefaultIntegrationsImpl);

  warnIfClientIsActive();

  const scope = getCurrentScope();
  scope.update(clientOptions.initialScope);

  if (clientOptions.spotlight && !clientOptions.integrations.some(({ name }) => name === SPOTLIGHT_INTEGRATION_NAME)) {
    clientOptions.integrations.push(
      spotlightIntegration({
        sidecarUrl: typeof clientOptions.spotlight === 'string' ? clientOptions.spotlight : undefined,
      }),
    );
  }

  const client = new NodeClient(clientOptions);
  // The client is on the current scope, from where it generally is inherited
  getCurrentScope().setClient(client);

  client.init();

  /*! rollup-include-cjs-only */
  debug.log(`SDK initialized from CommonJS`);
  /*! rollup-include-cjs-only-end */
  /*! rollup-include-esm-only */
  debug.log(`SDK initialized from ESM`);
  /*! rollup-include-esm-only-end */

  client.startClientReportTracking();

  updateScopeFromEnvVariables();

  if (process.env.VERCEL) {
    setupVercelKeepAlive(client);
  }

  // Add Node SDK specific OpenTelemetry setup. `setupEventContextTrace` reads the active span from the
  // OpenTelemetry context, so it only belongs here: without a BugTrack tracer provider a foreign OTel
  // span could otherwise override the BugTrack trace on error events.
  if (clientOptions.enableOpenTelemetrySetup) {
    initOpenTelemetry(client);
  }

  // Warn about missing or doubled channel injection. Runs after the client
  // is created so the debug logger is enabled and the warning is emitted.
  detectOrchestrionSetup();

  return client;
}

function getClientOptions(
  options: NodeOptions,
  getDefaultIntegrationsImpl: (options: Options) => Integration[],
): NodeClientOptions {
  const release = getRelease(options.release);

  const spotlight = getSpotlightConfig(options.spotlight);

  const tracesSampleRate = getTracesSampleRate(options.tracesSampleRate);
  const traceLifecycle = getTraceLifecycle(options.traceLifecycle);

  const mergedOptions = {
    ...options,
    dsn: options.dsn ?? process.env.BUGTRACK_DSN ?? dsnFromBugTrackEnv(),
    environment: options.environment ?? process.env.BUGTRACK_ENVIRONMENT,
    sendClientReports: options.sendClientReports ?? true,
    transport: options.transport ?? makeNodeTransport,
    stackParser: stackParserFromStackParserOptions(options.stackParser || defaultStackParser),
    release,
    tracesSampleRate,
    spotlight,
    traceLifecycle,
    // Most Node-based SDKs default to running without a BugTrack OpenTelemetry tracer provider. SDKs
    // that need OTel spans surfaced in BugTrack (nextjs, sveltekit) opt back in by passing `true`.
    enableOpenTelemetrySetup: options.enableOpenTelemetrySetup ?? false,
    debug: envToBool(options.debug ?? process.env.BUGTRACK_DEBUG),
  };

  const integrations = options.integrations;
  const defaultIntegrations = options.defaultIntegrations ?? getDefaultIntegrationsImpl(mergedOptions);

  const resolvedIntegrations = getIntegrationsToSetup({
    defaultIntegrations,
    integrations,
  });

  return {
    ...mergedOptions,
    integrations: resolvedIntegrations,
  };
}

function getRelease(release: NodeOptions['release']): string | undefined {
  if (release !== undefined) {
    return release;
  }

  const detectedRelease = getBugTrackRelease();
  if (detectedRelease !== undefined) {
    return detectedRelease;
  }

  return undefined;
}

function getTracesSampleRate(tracesSampleRate: NodeOptions['tracesSampleRate']): number | undefined {
  if (tracesSampleRate !== undefined) {
    return tracesSampleRate;
  }

  const sampleRateFromEnv = process.env.BUGTRACK_TRACES_SAMPLE_RATE;
  if (!sampleRateFromEnv) {
    return undefined;
  }

  const parsed = parseFloat(sampleRateFromEnv);
  return isFinite(parsed) ? parsed : undefined;
}

function getTraceLifecycle(traceLifecycle: NodeOptions['traceLifecycle']): 'stream' | 'static' {
  if (traceLifecycle !== undefined) {
    return traceLifecycle;
  }

  const lifecycleFromEnv = process.env.BUGTRACK_TRACE_LIFECYCLE;

  if (lifecycleFromEnv === 'stream' || lifecycleFromEnv === 'static') {
    return lifecycleFromEnv;
  }

  return 'stream';
}

/**
 * Update scope and propagation context based on environmental variables.
 *
 * See https://github.com/bugtrack/rfcs/blob/main/text/0071-continue-trace-over-process-boundaries.md
 * for more details.
 */
function updateScopeFromEnvVariables(): void {
  if (envToBool(process.env.BUGTRACK_USE_ENVIRONMENT) !== false) {
    const bugtrackTraceEnv = process.env.BUGTRACK_TRACE;
    const baggageEnv = process.env.BUGTRACK_BAGGAGE;
    const propagationContext = propagationContextFromHeaders(bugtrackTraceEnv, baggageEnv);
    getCurrentScope().setPropagationContext(propagationContext);
  }
}
