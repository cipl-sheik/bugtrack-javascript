/**
 * Connects BugTrack to an existing OpenTelemetry setup.
 *
 * Everything BugTrack sends that carries trace information (errors, logs, metrics and check-ins) is
 * attached to the OpenTelemetry span that is active when it happens, so it shows up on the same
 * trace as the spans your OpenTelemetry SDK exports. Outgoing request propagation is left to your
 * OpenTelemetry propagator.
 *
 * An active BugTrack span still takes precedence, so this only changes what happens when BugTrack has no
 * span of its own, which is the usual setup when OpenTelemetry owns tracing.
 *
 * This does not export any spans. Configure your own span exporter and point it at BugTrack using
 * {@link getOtlpTracesEndpoint}.
 */
export declare const openTelemetryIntegration: () => import("@bugtrack/core").Integration & {
    name: "OpenTelemetry";
};
/**
 * Builds the URL and auth headers for BugTrack's OTLP traces endpoint, to configure an
 * `OTLPTraceExporter` with.
 *
 * Returns `undefined` if the DSN cannot be parsed.
 *
 * @example
 *
 * ```javascript
 * import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
 * import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
 * import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
 *
 * const provider = new NodeTracerProvider({
 *   spanProcessors: [
 *     new BatchSpanProcessor(new OTLPTraceExporter(BugTrack.getOtlpTracesEndpoint('__DSN__'))),
 *   ],
 * });
 *
 * provider.register();
 *
 * BugTrack.init({
 *   dsn: '__DSN__',
 *   integrations: [BugTrack.openTelemetryIntegration()],
 * });
 * ```
 */
export declare function getOtlpTracesEndpoint(dsn: string): {
    url: string;
    headers: Record<string, string>;
} | undefined;
//# sourceMappingURL=opentelemetry.d.ts.map