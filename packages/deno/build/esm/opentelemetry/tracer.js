import { BUGTRACK_ORIGIN } from "@bugtrack/conventions/attributes";
import { trace } from "@opentelemetry/api";
import { isObjectLike, startInactiveSpan, startSpanManual } from "@bugtrack/core";
import _defineProperty from "../_virtual/_@oxc-project_runtime@0.162.0/helpers/esm/defineProperty.js";
// src/opentelemetry/tracer.ts
/**
* Set up a mock OTEL tracer to allow inter-op with OpenTelemetry emitted spans.
* This is not perfect but handles easy/common use cases.
*/
function setupOpenTelemetryTracer() {
	trace.disable();
	trace.setGlobalTracerProvider(new BugTrackDenoTraceProvider());
}
var BugTrackDenoTraceProvider = class {
	constructor() {
		_defineProperty(this, "_tracers", /* @__PURE__ */ new Map());
	}
	getTracer(name, version, options) {
		const key = `${name}@${version || ""}:${options?.schemaUrl || ""}`;
		if (!this._tracers.has(key)) this._tracers.set(key, new BugTrackDenoTracer());
		return this._tracers.get(key);
	}
};
var BugTrackDenoTracer = class {
	startSpan(name, options) {
		return startInactiveSpan({
			...options,
			links: convertSpanLinkType(options?.links),
			name,
			attributes: {
				...options?.attributes,
				[BUGTRACK_ORIGIN]: "manual",
				"bugtrack.deno_tracer": true
			}
		});
	}
	startActiveSpan(name, options, context, fn) {
		const opts = isObjectLike(options) ? options : {};
		const spanOpts = {
			...opts,
			links: convertSpanLinkType(opts.links),
			name,
			attributes: {
				...opts.attributes,
				[BUGTRACK_ORIGIN]: "manual",
				"bugtrack.deno_tracer": true
			}
		};
		return startSpanManual(spanOpts, typeof options === "function" ? options : typeof context === "function" ? context : typeof fn === "function" ? fn : () => {});
	}
};
/**
* Converts OpenTelemetry span links to BugTrack span links.
*
* Since `@opentelemetry/api` 1.10.0, link attribute values are typed as `unknown`.
* BugTrack's `SpanLink` only accepts strings, numbers, booleans and arrays of these as attribute values,
* so OTel links do not match its type.
*/
function convertSpanLinkType(links) {
	return links;
}
export { setupOpenTelemetryTracer };

//# sourceMappingURL=tracer.js.map