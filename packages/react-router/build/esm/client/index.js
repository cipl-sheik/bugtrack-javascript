import { ErrorBoundary, Profiler, captureReactException, reactErrorHandler, useProfiler, withErrorBoundary, withProfiler } from "@bugtrack/react";
import { init } from "./sdk.js";
import { reactRouterTracingIntegration } from "./tracingIntegration.js";
import { createBugTrackClientInstrumentation, isClientInstrumentationApiUsed, isNavigateHookInvoked } from "./createClientInstrumentation.js";
import { bugtrackOnError } from "./bugtrackOnError.js";
export * from "@bugtrack/browser";
export { ErrorBoundary, Profiler, bugtrackOnError, captureReactException, createBugTrackClientInstrumentation, init, isClientInstrumentationApiUsed, isNavigateHookInvoked, reactErrorHandler, reactRouterTracingIntegration, useProfiler, withErrorBoundary, withProfiler };
