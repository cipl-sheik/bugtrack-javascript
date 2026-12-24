import { init } from "./client/sdk.js";
import { createBugTrackClientInstrumentation, isClientInstrumentationApiUsed, isNavigateHookInvoked } from "./client/createClientInstrumentation.js";
import { reactRouterTracingIntegration } from "./client/tracingIntegration.js";
import { bugtrackOnError } from "./client/bugtrackOnError.js";
import { ErrorBoundary, Profiler, captureReactException, reactErrorHandler, useProfiler, withErrorBoundary, withProfiler } from "./client/index.js";
export * from "@bugtrack/browser";
export { ErrorBoundary, Profiler, bugtrackOnError, captureReactException, createBugTrackClientInstrumentation, init, isClientInstrumentationApiUsed, isNavigateHookInvoked, reactErrorHandler, reactRouterTracingIntegration, useProfiler, withErrorBoundary, withProfiler };
