let _opentelemetry_api = require("@opentelemetry/api");
let _bugtrack_opentelemetry = require("@bugtrack/opentelemetry");
// src/opentelemetry/tracer.ts
/**
* Set up a mock OTEL tracer to allow inter-op with OpenTelemetry emitted spans.
* This is not perfect but handles easy/common use cases.
*/
function setupOpenTelemetryTracer() {
	_opentelemetry_api.trace.setGlobalTracerProvider(new _bugtrack_opentelemetry.BugTrackTracerProvider());
}
exports.setupOpenTelemetryTracer = setupOpenTelemetryTracer;

//# sourceMappingURL=tracer.js.map