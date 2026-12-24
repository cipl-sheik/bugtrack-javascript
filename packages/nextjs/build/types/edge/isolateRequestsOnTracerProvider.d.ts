import type { TracerProvider } from '@opentelemetry/api';
/**
 * Whether the tracer wrapper already forked the isolation scope for the request the active context belongs to.
 */
export declare function isRequestIsolated(): boolean;
/**
 * Makes a tracer provider run the spans Next.js starts per request in an isolation scope of their own.
 *
 * The `spanStart` hook forks the isolation scope too, but it does not run for every request: no span is recorded
 * while tracing is disabled, and an ignored span does not emit it. Next.js starts these spans through the tracer
 * for every request either way.
 */
export declare function isolateRequestsOnTracerProvider(provider: TracerProvider): void;
//# sourceMappingURL=isolateRequestsOnTracerProvider.d.ts.map