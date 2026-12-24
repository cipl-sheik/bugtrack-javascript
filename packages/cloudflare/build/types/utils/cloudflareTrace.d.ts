/**
 * Sets the propagation context of the current scope to the Cloudflare trace of the invocation, so
 * errors, logs and spans get the trace id of the spans that Cloudflare exports.
 *
 * Only runs when BugTrack tracing is not set up (no `tracesSampleRate` or `tracesSampler`), so a trace
 * has one source: either the SDK or Cloudflare, never a mix of both.
 *
 * Does nothing when the current scope already continues a trace, for example an incoming BugTrack
 * trace, when Cloudflare does not trace the invocation, or when the runtime does not expose
 * `Span.spanContext()`.
 */
export declare function continueCloudflareTrace(context: unknown): void;
//# sourceMappingURL=cloudflareTrace.d.ts.map