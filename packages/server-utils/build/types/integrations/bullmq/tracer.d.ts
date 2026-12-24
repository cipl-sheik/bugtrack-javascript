import type { SpanOptions, TelemetrySpan, Tracer, BugTrackContext } from './types';
export declare class BugTrackBullMQTracer implements Tracer<BugTrackContext> {
    startSpan(name: string, options?: SpanOptions, context?: BugTrackContext): TelemetrySpan;
}
//# sourceMappingURL=tracer.d.ts.map