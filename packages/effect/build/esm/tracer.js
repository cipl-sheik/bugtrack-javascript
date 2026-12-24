import { BUGTRACK_OP, BUGTRACK_ORIGIN } from "@bugtrack/conventions/attributes";
import { HTTP_CLIENT, HTTP_SERVER } from "@bugtrack/conventions/op";
import { _INTERNAL_safeMathRandom, addNonEnumerableProperty, getActiveSpan, getCurrentScope, getDefaultCurrentScope, isObjectLike, startNewTrace, timestampInSeconds, withActiveSpan, withScope } from "@bugtrack/core";
import * as Context from "effect/Context";
import * as Exit from "effect/Exit";
import { succeed } from "effect/Layer";
import * as Option from "effect/Option";
import * as EffectTracer from "effect/Tracer";
import { contextExports, isEffectV4, layerExports } from "./compat.js";
// src/tracer.ts
const EFFECT_SPAN_SYMBOL = Symbol.for("@bugtrack/effect.EffectSpan");
function markEffectSpan(span) {
	addNonEnumerableProperty(span, EFFECT_SPAN_SYMBOL, true);
}
/**
* Whether this tracer created the span. A brand rather than an attribute check, because an unsampled
* span keeps no attributes.
*/
function isEffectSpan(span) {
	return span[EFFECT_SPAN_SYMBOL] === true;
}
const HTTP_METHODS = /* @__PURE__ */ new Set([
	"GET",
	"HEAD",
	"POST",
	"PUT",
	"DELETE",
	"CONNECT",
	"OPTIONS",
	"TRACE",
	"PATCH"
]);
/**
* Effect span names are chosen by whoever calls `Effect.withSpan`, so the name and the kind are the only
* signals available. Effect names its HTTP spans `http.server <method>`/`http.client <method>` (Effect v3
* and v4 before 4.0.2) or only `<method>` with a `server`/`client` kind (Effect 4.0.2 and later), which map
* onto the matching BugTrack ops. Every other span comes from user code or a third-party library, whose
* semantics we cannot infer, so op and origin stay unset and the span keeps the core defaults: no op, and
* a `manual` origin.
*/
function deriveOp(name, kind) {
	if (name.startsWith("http.server") || kind === "server" && HTTP_METHODS.has(name)) return HTTP_SERVER;
	if (name.startsWith("http.client") || kind === "client" && HTTP_METHODS.has(name)) return HTTP_CLIENT;
}
const BUGTRACK_SPAN_SYMBOL = Symbol.for("@bugtrack/effect.BugTrackSpan");
function isBugTrackSpan(span) {
	return BUGTRACK_SPAN_SYMBOL in span;
}
function getErrorMessage(exit) {
	if (!Exit.isFailure(exit)) return;
	const cause = exit.cause;
	if (isObjectLike(cause) && "reasons" in cause && Array.isArray(cause.reasons)) {
		const reasons = cause.reasons;
		for (const reason of reasons) {
			if (reason._tag === "Fail" && reason.error !== void 0) return String(reason.error);
			if (reason._tag === "Die" && reason.defect !== void 0) return String(reason.defect);
		}
		return "internal_error";
	}
	if (isObjectLike(cause) && "_tag" in cause) {
		const v3Cause = cause;
		if (v3Cause._tag === "Fail") return String(v3Cause.error);
		if (v3Cause._tag === "Die") return String(v3Cause.defect);
	}
	return "internal_error";
}
var BugTrackSpanWrapper = class {
	constructor(name, parent, context, links, startTime, kind, existingSpan, bugtrackStartTime) {
		this.name = name;
		this.context = context;
		this.kind = kind;
		this[BUGTRACK_SPAN_SYMBOL] = true;
		this._tag = "Span";
		this.attributes = /* @__PURE__ */ new Map();
		this.parent = parent;
		this.links = [...links];
		this.bugtrackSpan = existingSpan;
		this.annotations = context;
		this._bugtrackStartTime = bugtrackStartTime;
		const spanContext = this.bugtrackSpan.spanContext();
		this.spanId = spanContext.spanId;
		this.traceId = spanContext.traceId;
		this.sampled = this.bugtrackSpan.isRecording();
		this.status = {
			_tag: "Started",
			startTime
		};
	}
	attribute(key, value) {
		if (!this.bugtrackSpan.isRecording()) return;
		this.bugtrackSpan.setAttribute(key, value);
		this.attributes.set(key, value);
	}
	addLinks(links) {
		this.links.push(...links);
	}
	end(endTime, exit) {
		this.status = {
			_tag: "Ended",
			endTime,
			exit,
			startTime: this.status.startTime
		};
		if (!this.bugtrackSpan.isRecording()) return;
		if (Exit.isFailure(exit)) {
			const message = getErrorMessage(exit) ?? "internal_error";
			this.bugtrackSpan.setStatus({
				code: 2,
				message
			});
		} else this.bugtrackSpan.setStatus({ code: 1 });
		this.bugtrackSpan.end(this._toBugTrackTime(endTime));
	}
	event(name, startTime, attributes) {
		if (!this.bugtrackSpan.isRecording()) return;
		this.bugtrackSpan.addEvent(name, attributes, this._toBugTrackTime(startTime));
	}
	/**
	* Converts an Effect time to BugTrack's clock by adding its offset from the span's start.
	*
	* Effect's clock doesn't correct for clock drift (e.g. after the device slept), so its absolute times can be off
	* from the BugTrack spans around this one. Its durations are still correct, and this way we also respect end times
	* that were passed explicitly.
	*/
	_toBugTrackTime(effectTime) {
		if (!effectTime || !this.status.startTime) return;
		return this._bugtrackStartTime + Number(effectTime - this.status.startTime) / 1e9;
	}
};
const EXTERNAL_SPAN_KEY = "@bugtrack/effect/ExternalSpan";
/**
* Whether the tracer continues the trace of a `Tracer.externalSpan` parent. Effect v4 has no `FiberRef`
* and v3 before 3.11 has no `Context.Reference`, so the flag is a plain service in both. The cast is safe:
* the tracer reads it with `getRef` only on a v4 fiber, where it is a reference, and with
* `Context.getOption` on v3.
*/
const ExternalSpanFlag = isEffectV4 ? contextExports.Reference(EXTERNAL_SPAN_KEY, { defaultValue: () => false }) : contextExports.GenericTag(EXTERNAL_SPAN_KEY);
/**
* Makes the tracer continue the trace of a `Tracer.externalSpan` parent instead of ignoring it. Provide it
* next to `layerTracer` to continue every external span in the runtime, or provide it to a single
* effect with `Effect.provide` to continue only that one.
*/
const layerExternalSpan = succeed(ExternalSpanFlag, true);
/**
* Makes Effect record its spans with `tracer`. Effect v3 reads the tracer from its default services, which a
* `Tracer.Tracer` service does not change, so v3 needs `Layer.setTracer`.
*/
function makeTracerLayer(tracer) {
	return isEffectV4 ? succeed(EffectTracer.Tracer, tracer) : layerExports.setTracer(tracer);
}
/**
* The fiber whose operation is being evaluated. Effect hands the fiber to the `context` hook but not to
* `span`, which runs synchronously inside it, so the hook keeps the fiber here for that extent.
*/
let currentFiber;
function continuesExternalSpans(fiber) {
	if (fiber.getRef) return fiber.getRef(ExternalSpanFlag);
	return fiber.currentContext !== void 0 && Option.getOrElse(Context.getOption(fiber.currentContext, ExternalSpanFlag), () => false);
}
function getFiberSpan(fiber) {
	return isEffectV4 ? fiber.cache?.span : fiber.currentSpan;
}
function withFiberContext(fiber, execution) {
	const previousFiber = currentFiber;
	currentFiber = fiber;
	try {
		const currentSpan = getFiberSpan(fiber);
		if (currentSpan === void 0 || !isBugTrackSpan(currentSpan)) return execution();
		return withActiveSpan(currentSpan.bugtrackSpan, execution);
	} finally {
		currentFiber = previousFiber;
	}
}
/**
* Starts the BugTrack span for an Effect span, rooted or parented the way Effect asked for.
*
* - A parent this tracer created becomes the BugTrack parent.
* - Any other parent (`Tracer.externalSpan` bridging a trace this SDK did not start, such as an
*   OpenTelemetry span of another app in the same process or persisted trace state) is ignored unless
*   {@link layerExternalSpan} is provided, so a span joins a foreign trace only when the user
*   asked for it. The span then nests where Effect would have put it without the `parent` option: under
*   the fiber's current span, or parentless. With the layer, the span continues that trace: it is a root
*   span whose `parent_span_id` is the external span. No dynamic sampling context is frozen, so the SDK
*   builds one from the client the way it does for a head-of-trace span.
* - Without a parent, the span nests under a foreign active BugTrack span (an `http.server` span from the
*   Node SDK, a pageload in the browser) but never under a span this tracer created: Effect's own parent
*   tracking is authoritative for those, so an active one is an enclosing `root: true` span or a span
*   leaked from another fiber through the async context. Effect reports `root: true` for every
*   parentless span, so the flag adds nothing and is not consulted.
* - A root span starts a new trace when `newTraceForRootSpans` is set, unless the user set up the
*   current scope (`BugTrack.continueTrace`, `BugTrack.withScope`, an HTTP request's isolation scope).
*/
function startBugTrackSpan(startInactiveSpan, options, parent, newTraceForRootSpans) {
	if (Option.isSome(parent)) {
		const parentSpan = parent.value;
		if (isBugTrackSpan(parentSpan)) return startInactiveSpan({
			...options,
			parentSpan: parentSpan.bugtrackSpan
		});
		if (currentFiber !== void 0 && continuesExternalSpans(currentFiber)) return withScope((scope) => {
			scope.setPropagationContext({
				traceId: parentSpan.traceId,
				parentSpanId: parentSpan.spanId,
				sampled: parentSpan.sampled,
				sampleRand: _INTERNAL_safeMathRandom()
			});
			return startInactiveSpan({
				parentSpan: null,
				...options
			});
		});
		const enclosingSpan = currentFiber && getFiberSpan(currentFiber);
		if (enclosingSpan !== void 0 && isBugTrackSpan(enclosingSpan)) return startInactiveSpan({
			...options,
			parentSpan: enclosingSpan.bugtrackSpan
		});
	}
	const activeSpan = getActiveSpan();
	if (activeSpan && !isEffectSpan(activeSpan)) return startInactiveSpan({
		...options,
		parentSpan: activeSpan
	});
	const isProcessTrace = getCurrentScope().getPropagationContext().traceId === getDefaultCurrentScope().getPropagationContext().traceId;
	if (newTraceForRootSpans && isProcessTrace) return startNewTrace(() => startInactiveSpan(options));
	return startInactiveSpan({
		parentSpan: null,
		...options
	});
}
function createBugTrackSpan(startInactiveSpan, newTraceForRootSpans, name, parent, context, links, startTime, kind) {
	const op = deriveOp(name, kind);
	const origin = op && "auto.http.effect";
	const bugtrackStartTime = timestampInSeconds();
	const newSpan = startBugTrackSpan(startInactiveSpan, {
		name,
		startTime: bugtrackStartTime,
		attributes: {
			...op && { [BUGTRACK_OP]: op },
			...origin && { [BUGTRACK_ORIGIN]: origin }
		}
	}, parent, newTraceForRootSpans);
	markEffectSpan(newSpan);
	return new BugTrackSpanWrapper(name, parent, context, links, startTime, kind, newSpan, bugtrackStartTime);
}
const makeBugTrackTracerV3 = (startInactiveSpan, newTraceForRootSpans) => {
	return EffectTracer.make({
		span(name, parent, context, links, startTime, kind) {
			return createBugTrackSpan(startInactiveSpan, newTraceForRootSpans, name, parent, context, links, startTime, kind);
		},
		context(execution, fiber) {
			return withFiberContext(fiber, execution);
		}
	});
};
const makeBugTrackTracerV4 = (startInactiveSpan, newTraceForRootSpans) => {
	const EFFECT_EVALUATE = "~effect/Effect/evaluate";
	return EffectTracer.make({
		span(options) {
			return createBugTrackSpan(startInactiveSpan, newTraceForRootSpans, options.name, options.parent, options.annotations, options.links, options.startTime, options.kind);
		},
		context(primitive, fiber) {
			return withFiberContext(fiber, () => primitive[EFFECT_EVALUATE](fiber));
		}
	});
};
/**
* Creates an Effect `Tracer` that records Effect spans as BugTrack spans.
*
* Use the `Tracer` exported from `@bugtrack/effect` rather than calling this directly — the
* client and server entries each bind the right `startInactiveSpan` for their platform.
*
* `newTraceForRootSpans` is the one behavioural difference between the platforms: Effect gives every
* parentless span a fresh trace id, and on a long-lived server nothing else forks the propagation
* context, so the server tracer follows Effect and starts a new trace. In the browser the page trace is
* the intended home of every span, so the client tracer keeps parentless spans in it.
*/
function makeBugTrackTracer(startInactiveSpan, newTraceForRootSpans) {
	return isEffectV4 ? makeBugTrackTracerV4(startInactiveSpan, newTraceForRootSpans) : makeBugTrackTracerV3(startInactiveSpan, newTraceForRootSpans);
}
export { layerExternalSpan, makeBugTrackTracer, makeTracerLayer };

//# sourceMappingURL=tracer.js.map