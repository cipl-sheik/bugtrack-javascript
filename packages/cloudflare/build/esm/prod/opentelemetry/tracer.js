import { trace } from "@opentelemetry/api";
import { BugTrackTracerProvider } from "@bugtrack/opentelemetry";
// src/opentelemetry/tracer.ts
/**
* Set up a mock OTEL tracer to allow inter-op with OpenTelemetry emitted spans.
* This is not perfect but handles easy/common use cases.
*/
function setupOpenTelemetryTracer() {
	trace.setGlobalTracerProvider(new BugTrackTracerProvider());
}
export { setupOpenTelemetryTracer };

//# sourceMappingURL=tracer.js.map