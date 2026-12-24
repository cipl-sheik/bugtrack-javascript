if (globalThis.performance === void 0) globalThis.performance = {
	timeOrigin: 0,
	now: () => Date.now()
};
import { BUGTRACK_BUFFER_FULL_ERROR, BugTrackNonRecordingSpan, GLOBAL_OBJ, SDK_VERSION, SEMANTIC_ATTRIBUTE_BUGTRACK_OP, SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN, SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE, Scope, _INTERNAL_captureOptionsSetByUser, _INTERNAL_safeMathRandom, _INTERNAL_setSpanForScope, addBreadcrumb, addChildSpanToSpan, addEventProcessor, addIntegration, applySdkMetadata, baggageHeaderToDynamicSamplingContext, bindScopeToEmitter, captureCheckIn, captureConsoleIntegration, captureEvent, captureException, captureFeedback, captureMessage, close, consoleIntegration, consoleIntegration as consoleIntegration$1, consoleLoggingIntegration, consoleSandbox, continueTrace, conversationIdIntegration, createConsolaReporter, createFetchIntegration, createStackParser, createTransport, createTransport as createTransport$1, debug, dedupeIntegration, dedupeIntegration as dedupeIntegration$1, derefWeakRef, dsnFromBugTrackEnv, dynamicSamplingContextToBugTrackBaggageHeader, eventFiltersIntegration, eventFiltersIntegration as eventFiltersIntegration$1, extraErrorDataIntegration, featureFlagsIntegration, flush, functionToStringIntegration, functionToStringIntegration as functionToStringIntegration$1, generateTraceId, getActiveSpan, getActiveSpan as getActiveSpan$1, getAsyncContextStrategy, getCapturedScopesOnSpan, getClient, getClient as getClient$1, getCurrentScope, getCurrentScope as getCurrentScope$1, getDefaultCurrentScope, getDefaultIsolationScope, getDynamicSamplingContextFromSpan, getGlobalScope, getIntegrationsToSetup, getIsolationScope, getIsolationScope as getIsolationScope$1, getMainCarrier, getRootSpan, getSpanDescendants, getSpanStatusFromHttpCode, getTraceData, getTraceData as getTraceData$1, getTraceMetaTags, getTunnelPath, getVercelEnv, growthbookIntegration, handleTunnelRequest, instrumentSupabaseClient, isContinuingTrace, isEnabled, isInitialized, isTracingSuppressed as isTracingSuppressed$1, lastEventId, linkedErrorsIntegration, linkedErrorsIntegration as linkedErrorsIntegration$1, logger, makeWeakRef, markSpanAsTracerProviderSpan, metrics, moduleMetadataIntegration, otelTimeInputToSeconds, propagationContextFromHeaders, requestDataIntegration, requestDataIntegration as requestDataIntegration$1, rewriteFramesIntegration, setAsyncContextStrategy, setAttribute, setAttributes, setCapturedScopesOnSpan, setContext, setConversationId, setCurrentClient, setExtra, setExtras, setHttpStatus, setMeasurement, setTag, setTags, setUser, shouldContinueTrace, spanIsIgnored, spanKindToName, spanStreamingIntegration, spanToBaggageHeader, spanToJSON, spanToStaticSpanJSON, spanToTraceHeader, stackParserFromStackParserOptions, startInactiveSpan, startInactiveSpan as startInactiveSpan$1, startNewTrace, startNewTrace as startNewTrace$1, startSpan, startSpanManual, supabaseIntegration, suppressTracing, suppressTracing as suppressTracing$1, updateSpanName, warnIfClientIsActive, withActiveSpan, withIsolationScope, withMonitor, withScope, withScope as withScope$1, withStaticSpan, withStreamedSpan, zodErrorsIntegration } from "@bugtrack/core";
import { ServerRuntimeClient, _INTERNAL_getReleaseFromCommitEnv, handleTunnelRequestIfMatched, isTunnelRequest, nodeStackLineParser, serveTunnelIntegration, trpcMiddleware, wrapMcpServerWithBugTrack } from "@bugtrack/core/server";
import { createLangChainCallbackHandler, getOtlpTracesEndpoint, instrumentAnthropicAiClient, instrumentCreateReactAgent, instrumentGoogleGenAIClient, instrumentLangChainEmbeddings, instrumentMistralAiClient, instrumentOpenAiClient, instrumentStateGraph, instrumentTypeSafeClient, openTelemetryIntegration } from "@bugtrack/server-utils/no-diagnostic-channels";
import * as api from "@opentelemetry/api";
import { DiagLogLevel, ROOT_CONTEXT, TraceFlags, context, createContextKey, diag, isSpanContextValid, propagation, trace } from "@opentelemetry/api";
import { AsyncLocalStorage } from "node:async_hooks";
// ../conventions/dist/attributes.mjs
const wb = "bugtrack.kind";
// ../opentelemetry/build/esm/index.js
const BUGTRACK_TRACE_STATE_DSC = "bugtrack.dsc";
const BUGTRACK_TRACE_STATE_SAMPLED_NOT_RECORDING = "bugtrack.sampled_not_recording";
const BUGTRACK_SCOPES_CONTEXT_KEY = /* @__PURE__ */ createContextKey("bugtrack_scopes");
const BUGTRACK_FORK_ISOLATION_SCOPE_CONTEXT_KEY = /* @__PURE__ */ createContextKey("bugtrack_fork_isolation_scope");
const BUGTRACK_FORK_SET_SCOPE_CONTEXT_KEY = /* @__PURE__ */ createContextKey("bugtrack_fork_set_scope");
const BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY = /* @__PURE__ */ createContextKey("bugtrack_fork_set_isolation_scope");
const SCOPE_CONTEXT_FIELD = "context";
/**
* Try to get the current scopes from the given OTEL context.
* This requires a Context Manager that was wrapped with getWrappedContextManager.
*/
function getScopesFromContext(context) {
	return context.getValue(BUGTRACK_SCOPES_CONTEXT_KEY);
}
/**
* Set the current scopes on an OTEL context.
* This will return a forked context with the Propagation Context set.
*/
function setScopesOnContext(context, scopes) {
	return context.setValue(BUGTRACK_SCOPES_CONTEXT_KEY, scopes);
}
/**
* Set the context on the scope so we can later look it up.
* We need this to get the context from the scope in the `trace` functions.
*
* We use WeakRef to avoid a circular reference between the scope and the context.
* The context holds scopes (via BUGTRACK_SCOPES_CONTEXT_KEY), and if the scope held
* a strong reference back to the context, neither could be garbage collected even
* when the context is no longer reachable from application code (e.g., after a
* request completes but pooled connections retain patched callbacks).
*/
function setContextOnScope(scope, context) {
	scope.refs[SCOPE_CONTEXT_FIELD] = makeWeakRef(context);
}
/**
* Get the context related to a scope.
* Returns undefined if the context has been garbage collected (when WeakRef is used).
*/
function getContextFromScope(scope) {
	return derefWeakRef(scope.refs[SCOPE_CONTEXT_FIELD]);
}
/**
* Minimal implementation of the W3C `tracestate` field as a `@opentelemetry/api`
* `TraceState`. New entries are inserted at the front of the list, and updating
* an existing key moves it to the front.
*
* See https://www.w3.org/TR/trace-context/#tracestate-field for the field spec.
*/
var TraceState = class TraceState {
	constructor() {
		this._internalState = /* @__PURE__ */ new Map();
	}
	/** @inheritDoc */
	set(key, value) {
		const next = this._clone();
		if (next._internalState.has(key)) next._internalState.delete(key);
		next._internalState.set(key, value);
		return next;
	}
	/** @inheritDoc */
	unset(key) {
		const next = this._clone();
		next._internalState.delete(key);
		return next;
	}
	/** @inheritDoc */
	get(key) {
		return this._internalState.get(key);
	}
	/** @inheritDoc */
	serialize() {
		return Array.from(this._internalState.keys()).reverse().map((key) => `${key}=${this._internalState.get(key)}`).join(",");
	}
	_clone() {
		const next = new TraceState();
		next._internalState = new Map(this._internalState);
		return next;
	}
};
/**
* Generate a TraceState for the given data.
*/
function makeTraceState({ dsc, sampled }) {
	const dscString = dsc ? dynamicSamplingContextToBugTrackBaggageHeader(dsc) : void 0;
	const traceStateBase = new TraceState();
	const traceStateWithDsc = dscString ? traceStateBase.set(BUGTRACK_TRACE_STATE_DSC, dscString) : traceStateBase;
	return sampled === false ? traceStateWithDsc.set(BUGTRACK_TRACE_STATE_SAMPLED_NOT_RECORDING, "1") : traceStateWithDsc;
}
const BUGTRACK_TRACE_HEADER = "bugtrack-trace";
const BUGTRACK_BAGGAGE_HEADER = "baggage";
const W3C_TRACEPARENT_HEADER = "traceparent";
/**
* A minimal OpenTelemetry `TextMapPropagator` that injects and extracts BugTrack trace data.
*
* This propagator only supports injecting/extracting from current context, for simplicity sake.
* It will bail and do nothing if using a different context.
*/
var BugTrackPropagator = class {
	/** @inheritDoc */
	inject(ctx, carrier, setter) {
		if (ctx !== context.active()) {
			consoleSandbox(() => {
				console.warn("BugTrackPropagator: Injecting trace data of a different context than the active one is not supported. Skipping injection.");
			});
			return;
		}
		if (isTracingSuppressed$1()) return;
		const { propagateTraceparent } = getClient$1()?.getOptions() ?? {};
		const { "bugtrack-trace": bugtrackTrace, baggage, traceparent } = getTraceData$1({ propagateTraceparent });
		if (bugtrackTrace) setter.set(carrier, BUGTRACK_TRACE_HEADER, bugtrackTrace);
		if (baggage) setter.set(carrier, BUGTRACK_BAGGAGE_HEADER, baggage);
		if (traceparent) setter.set(carrier, W3C_TRACEPARENT_HEADER, traceparent);
	}
	/** @inheritDoc */
	extract(ctx, carrier, getter) {
		const maybeBugTrackTraceHeader = getter.get(carrier, BUGTRACK_TRACE_HEADER);
		const baggage = getter.get(carrier, BUGTRACK_BAGGAGE_HEADER);
		return getContextWithRemoteActiveSpanAndScopes(ctx, {
			bugtrackTrace: Array.isArray(maybeBugTrackTraceHeader) ? maybeBugTrackTraceHeader[0] : maybeBugTrackTraceHeader,
			baggage
		});
	}
	/** @inheritDoc */
	fields() {
		return [
			BUGTRACK_TRACE_HEADER,
			BUGTRACK_BAGGAGE_HEADER,
			W3C_TRACEPARENT_HEADER
		];
	}
};
function getContextWithRemoteActiveSpan(ctx, { bugtrackTrace, baggage }) {
	const { traceId, parentSpanId, sampled, dsc } = propagationContextFromHeaders(bugtrackTrace, baggage);
	const client = getClient$1();
	const incomingDsc = baggageHeaderToDynamicSamplingContext(baggage);
	if (!parentSpanId || client && !shouldContinueTrace(client, incomingDsc?.org_id)) return ctx;
	const spanContext = generateRemoteSpanContext({
		traceId,
		spanId: parentSpanId,
		sampled,
		dsc
	});
	return trace.setSpanContext(ctx, spanContext);
}
/**
* Build a context that continues an incoming trace as a remote active span, with scopes ensured.
* Returns the context so it can be used to implement an OpenTelemetry propagator's `extract`.
*/
function getContextWithRemoteActiveSpanAndScopes(ctx, options) {
	const ctxWithRemoteSpan = getContextWithRemoteActiveSpan(ctx, options);
	return ensureScopesOnContext(ctxWithRemoteSpan, trace.getSpanContext(ctxWithRemoteSpan) !== void 0);
}
function ensureScopesOnContext(ctx, isContinuingTrace) {
	const scopes = getScopesFromContext(ctx);
	const scope = scopes ? scopes.scope : getCurrentScope$1().clone();
	if (!scopes && !isContinuingTrace) {
		const propagationContext = scope.getPropagationContext();
		scope.setPropagationContext({
			...propagationContext,
			traceId: generateTraceId(),
			sampleRand: _INTERNAL_safeMathRandom()
		});
	}
	return setScopesOnContext(ctx, {
		scope,
		isolationScope: scopes ? scopes.isolationScope : getIsolationScope$1()
	});
}
function generateRemoteSpanContext({ spanId, traceId, sampled, dsc }) {
	const traceState = makeTraceState({
		dsc,
		sampled
	});
	return {
		traceId,
		spanId,
		isRemote: true,
		traceFlags: sampled ? TraceFlags.SAMPLED : TraceFlags.NONE,
		traceState
	};
}
const SUPPRESS_TRACING_KEY = /* @__PURE__ */ createContextKey("OpenTelemetry SDK Context Key SUPPRESS_TRACING");
/** Whether tracing is suppressed in the given context. */
function isTracingSuppressed(context) {
	return context.getValue(SUPPRESS_TRACING_KEY) === true;
}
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
var BugTrackTracer = class {
	/** @inheritdoc */
	startSpan(name, options = {}, ctx) {
		const parentContext = ctx || context.active();
		const parentSpanCandidate = options.root ? void 0 : trace.getSpan(parentContext);
		const parentSpan = parentSpanCandidate && isSpanContextValid(parentSpanCandidate.spanContext()) ? parentSpanCandidate : void 0;
		if (isTracingSuppressed(parentContext)) return this._createNonRecordingSpan(parentSpan);
		const span = this._startBugTrackSpan(name, options, parentSpan, ctx !== void 0);
		markSpanAsTracerProviderSpan(span);
		return span;
	}
	startActiveSpan(name, optionsOrFn, contextOrFn, fn) {
		const options = typeof optionsOrFn === "function" ? {} : optionsOrFn;
		const explicitCtx = typeof contextOrFn === "function" || contextOrFn === void 0 ? void 0 : contextOrFn;
		const ctx = explicitCtx ?? context.active();
		const callback = typeof optionsOrFn === "function" ? optionsOrFn : typeof contextOrFn === "function" ? contextOrFn : fn;
		const span = this.startSpan(name, options, explicitCtx);
		const capturedIsolationScope = getCapturedScopesOnSpan(span).isolationScope;
		const withCapturedIsolationScope = (contextToFork) => capturedIsolationScope ? contextToFork.setValue(BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY, capturedIsolationScope) : contextToFork;
		if (spanIsIgnored(span) && this._hasParentSpan(options, explicitCtx)) return context.with(withCapturedIsolationScope(ctx), () => callback(span));
		return context.with(withCapturedIsolationScope(trace.setSpan(ctx, span)), () => {
			if (trace.getSpan(context.active()) !== span) return withScope$1((scope) => {
				_INTERNAL_setSpanForScope(scope, span);
				return callback(span);
			});
			_INTERNAL_setSpanForScope(getCurrentScope$1(), span);
			return callback(span);
		});
	}
	/**
	* Whether a span started with these arguments gets a parent. Mirrors the parent lookup in `startSpan`
	* plus core's fallback to the scope's active span, which is what parents the span on runtimes without an
	* OTel context manager.
	*/
	_hasParentSpan(options, explicitCtx) {
		if (options.root) return false;
		const parentSpan = explicitCtx ? trace.getSpan(explicitCtx) : getActiveSpan$1();
		return !!parentSpan && isSpanContextValid(parentSpan.spanContext());
	}
	_startBugTrackSpan(name, options, parentSpan, hasExplicitContext) {
		const bugtrackOptions = {
			name,
			attributes: options.attributes || {},
			links: convertSpanLinkType(options.links),
			startTime: options.startTime != null ? otelTimeInputToSeconds(options.startTime) : void 0
		};
		if (options.kind) bugtrackOptions.attributes[wb] = spanKindToName(options.kind);
		if (options.root) return startNewTrace$1(() => startInactiveSpan$1({
			...bugtrackOptions,
			parentSpan: null
		}));
		if (parentSpan) return startInactiveSpan$1({
			...bugtrackOptions,
			parentSpan
		});
		return startInactiveSpan$1({
			...bugtrackOptions,
			parentSpan: hasExplicitContext ? null : void 0
		});
	}
	_createNonRecordingSpan(parentSpan) {
		const traceId = parentSpan?.spanContext().traceId ?? getCurrentScope$1().getPropagationContext().traceId;
		const span = new BugTrackNonRecordingSpan({ traceId });
		if (parentSpan) addChildSpanToSpan(parentSpan, span);
		setCapturedScopesOnSpan(span, getCurrentScope$1(), getIsolationScope$1());
		return span;
	}
};
/**
* A minimal OpenTelemetry TracerProvider which creates native BugTrack spans.
*/
var BugTrackTracerProvider = class {
	constructor() {
		this._tracers = /* @__PURE__ */ new Map();
	}
	/** @inheritdoc */
	getTracer(name, version, options) {
		const key = JSON.stringify([
			name,
			version,
			options
		]);
		const cachedTracer = this._tracers.get(key);
		if (cachedTracer) return cachedTracer;
		const tracer = new BugTrackTracer();
		this._tracers.set(key, tracer);
		return tracer;
	}
	/** Compatibility with SDK tracer providers. */
	forceFlush() {
		return Promise.resolve();
	}
	/** Compatibility with SDK tracer providers. */
	shutdown() {
		return Promise.resolve();
	}
};
/**
* Merge BugTrack scopes into an OpenTelemetry {@link Context} and apply trace-context adjustments
* used by BugTrack OpenTelemetry context manager(s).
*
* @param context - Context passed into `ContextManager.with`.
* @param activeContext - Context that was active before entering `with` (e.g. `this.active()`), used
*   to restore the parent span when the incoming span is marked ignored for children.
* @returns A new context ready for `super.with` / `AsyncLocalStorage.run`.
*/
function buildContextWithBugTrackScopes(context) {
	const currentScopes = getScopesFromContext(context);
	const currentScope = currentScopes?.scope || getCurrentScope$1();
	const currentIsolationScope = currentScopes?.isolationScope || getIsolationScope$1();
	const shouldForkIsolationScope = context.getValue(BUGTRACK_FORK_ISOLATION_SCOPE_CONTEXT_KEY) === true;
	const scope = context.getValue(BUGTRACK_FORK_SET_SCOPE_CONTEXT_KEY);
	const isolationScope = context.getValue(BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY);
	const newCurrentScope = scope || currentScope.clone();
	const ctx2 = setScopesOnContext(context, {
		scope: newCurrentScope,
		isolationScope: isolationScope || (shouldForkIsolationScope ? currentIsolationScope.clone() : currentIsolationScope)
	}).deleteValue(BUGTRACK_FORK_ISOLATION_SCOPE_CONTEXT_KEY).deleteValue(BUGTRACK_FORK_SET_SCOPE_CONTEXT_KEY).deleteValue(BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY);
	if (!scope || !getContextFromScope(scope)) setContextOnScope(newCurrentScope, ctx2);
	return ctx2;
}
const ADD_LISTENER_METHODS = [
	"addListener",
	"on",
	"once",
	"prependListener",
	"prependOnceListener"
];
/**
* OpenTelemetry-compatible context manager using Node.js `AsyncLocalStorage`.
*/
var BugTrackAsyncLocalStorageContextManager = class {
	constructor(asyncLocalStorage) {
		this._kOtListeners = Symbol("OtListeners");
		this._wrapped = false;
		this._asyncLocalStorage = asyncLocalStorage;
	}
	active() {
		return this._asyncLocalStorage.getStore() ?? ROOT_CONTEXT;
	}
	with(context, fn, thisArg, ...args) {
		const ctx2 = buildContextWithBugTrackScopes(context);
		const cb = thisArg == null ? fn : fn.bind(thisArg);
		return this._asyncLocalStorage.run(ctx2, cb, ...args);
	}
	enable() {
		return this;
	}
	disable() {
		try {
			this._asyncLocalStorage.disable();
		} catch {}
		return this;
	}
	bind(context, target) {
		if (isEventEmitter(target)) return this._bindEventEmitter(context, target);
		if (typeof target === "function") return this._bindFunction(context, target);
		return target;
	}
	/**
	* Gets underlying AsyncLocalStorage and symbol to allow lookup of scope.
	* This is BugTrack-specific.
	*/
	getAsyncLocalStorageLookup() {
		return {
			asyncLocalStorage: this._asyncLocalStorage,
			contextSymbol: BUGTRACK_SCOPES_CONTEXT_KEY
		};
	}
	_bindFunction(context, target) {
		const managerWith = this.with.bind(this);
		const contextWrapper = function(...args) {
			return managerWith(context, () => target.apply(this, args));
		};
		Object.defineProperty(contextWrapper, "length", {
			enumerable: false,
			configurable: true,
			writable: false,
			value: target.length
		});
		return contextWrapper;
	}
	_bindEventEmitter(context, ee) {
		if (this._getPatchMap(ee) !== void 0) return ee;
		if (this._createPatchMap(ee) === void 0) return ee;
		for (const methodName of ADD_LISTENER_METHODS) {
			const original = getMethod(ee, methodName);
			if (!original) continue;
			trySetMethod(ee, methodName, this._patchAddListener(ee, original, context));
		}
		for (const methodName of ["removeListener", "off"]) {
			const original = getMethod(ee, methodName);
			if (!original) continue;
			trySetMethod(ee, methodName, this._patchRemoveListener(ee, original));
		}
		const removeAllListeners = getMethod(ee, "removeAllListeners");
		if (removeAllListeners) trySetMethod(ee, "removeAllListeners", this._patchRemoveAllListeners(ee, removeAllListeners));
		return ee;
	}
	_patchRemoveListener(ee, original) {
		const contextManager = this;
		return function(event, listener) {
			const events = contextManager._getPatchMap(ee)?.[event];
			if (events === void 0) return original.call(this, event, listener);
			const patchedListener = events.get(listener);
			return original.call(this, event, patchedListener || listener);
		};
	}
	_patchRemoveAllListeners(ee, original) {
		const contextManager = this;
		return function(event) {
			const map = contextManager._getPatchMap(ee);
			if (map !== void 0) {
				if (arguments.length === 0) contextManager._createPatchMap(ee);
				else if (event !== void 0 && map[event] !== void 0) delete map[event];
			}
			return original.apply(this, arguments);
		};
	}
	_patchAddListener(ee, original, context) {
		const contextManager = this;
		return function(event, listener) {
			if (contextManager._wrapped) return original.call(this, event, listener);
			const map = contextManager._getPatchMap(ee) ?? contextManager._createPatchMap(ee);
			if (map === void 0) return original.call(this, event, listener);
			let listeners = map[event];
			if (listeners === void 0) {
				listeners = /* @__PURE__ */ new WeakMap();
				map[event] = listeners;
			}
			const patchedListener = contextManager.bind(context, listener);
			listeners.set(listener, patchedListener);
			contextManager._wrapped = true;
			try {
				return original.call(this, event, patchedListener);
			} finally {
				contextManager._wrapped = false;
			}
		};
	}
	/**
	* Attach a fresh patch map to the emitter. Returns `undefined` if the emitter does not accept the
	* property (e.g. it is frozen or sealed), in which case the emitter must not be patched at all —
	* without a patch map the remove-listener patches could not resolve their wrapped listeners.
	*/
	_createPatchMap(ee) {
		const map = Object.create(null);
		try {
			ee[this._kOtListeners] = map;
		} catch {
			return;
		}
		return this._getPatchMap(ee) === map ? map : void 0;
	}
	_getPatchMap(ee) {
		return ee[this._kOtListeners];
	}
};
/**
* Duck-typed `EventEmitter` check.
*
* We use this instead of `instanceof EventEmitter` so it also works in non-Node.js environments (e.g. vercel-edge)
* and across realms. Both `on` and `emit` must be callable — checking only for the presence of an `on` property
* would classify plain objects like `{ on: true }` as emitters and later try to call a non-function.
*/
function isEventEmitter(target) {
	if (typeof target !== "object" || !target) return false;
	const candidate = target;
	return typeof candidate.on === "function" && typeof candidate.emit === "function";
}
/**
* Read a method off an emitter, ignoring inherited or own properties that are not callable.
*/
function getMethod(ee, methodName) {
	const value = ee[methodName];
	return typeof value === "function" ? value : void 0;
}
/**
* Assign a patched method back onto the emitter. Emitters may be frozen or expose getter-only methods,
* in which case we leave the original method in place instead of throwing.
*/
function trySetMethod(ee, methodName, patched) {
	try {
		ee[methodName] = patched;
	} catch {}
}
/**
* Forks the current scope and sets the provided span as active span in the context of the provided callback. Can be
* passed `null` to start an entirely new span tree.
*
* @param span Spans started in the context of the provided callback will be children of this span. If `null` is passed,
* spans started within the callback will be root spans.
* @param callback Execution context in which the provided span will be active. Is passed the newly forked scope.
* @returns the value returned from the provided callback function.
*/
function withActiveSpan$1(span, callback) {
	const newContextWithActiveSpan = span ? trace.setSpan(context.active(), span) : trace.deleteSpan(context.active());
	return context.with(newContextWithActiveSpan, () => {
		const scope = getCurrentScope$1();
		_INTERNAL_setSpanForScope(scope, span ?? void 0);
		return callback(scope);
	});
}
/**
* Returns the currently active span, or the active span of the given scope's context.
*
* Spans with an invalid span context (e.g. a malformed incoming trace/span id put on the context by
* a propagator) are ignored, matching the OTel SDK tracer, so consumers start a fresh trace instead
* of continuing a broken one.
*/
function getActiveSpan$2(scope) {
	const span = scope ? getSpanFromScope(scope) : trace.getActiveSpan();
	return span && isSpanContextValid(span.spanContext()) ? span : void 0;
}
function getSpanFromScope(scope) {
	const ctx = getContextFromScope(scope);
	return ctx ? trace.getSpan(ctx) : void 0;
}
/**
* Sets the async context strategy to use follow the OTEL context under the hood.
* We handle forking a hub inside of our custom OTEL Context Manager (./otelContextManager.ts)
*/
function setOpenTelemetryContextAsyncContextStrategy() {
	const asyncLocalStorage = getAsyncContextStrategy(getMainCarrier()).getTracingChannelBinding?.()?.asyncLocalStorage ?? new AsyncLocalStorage();
	function getScopes() {
		const scopes = getScopesFromContext(api.context.active());
		if (scopes) return scopes;
		return {
			scope: getDefaultCurrentScope(),
			isolationScope: getDefaultIsolationScope()
		};
	}
	function withScope(callback) {
		const ctx = api.context.active();
		return api.context.with(ctx, () => {
			return callback(getCurrentScope());
		});
	}
	function withSetScope(scope, callback) {
		const ctx = getContextFromScope(scope) || api.context.active();
		return api.context.with(ctx.setValue(BUGTRACK_FORK_SET_SCOPE_CONTEXT_KEY, scope), () => {
			return callback(scope);
		});
	}
	function withIsolationScope(callback) {
		const ctx = api.context.active();
		return api.context.with(ctx.setValue(BUGTRACK_FORK_ISOLATION_SCOPE_CONTEXT_KEY, true), () => {
			const scope = getCurrentScope();
			if (!isContinuingTrace(scope.getPropagationContext())) scope.setPropagationContext({
				traceId: generateTraceId(),
				sampleRand: _INTERNAL_safeMathRandom()
			});
			return callback(getIsolationScope());
		});
	}
	function withSetIsolationScope(isolationScope, callback) {
		const ctx = api.context.active();
		return api.context.with(ctx.setValue(BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY, isolationScope), () => {
			return callback(getIsolationScope());
		});
	}
	function getCurrentScope() {
		return getScopes().scope;
	}
	function getIsolationScope() {
		return getScopes().isolationScope;
	}
	function getTracingChannelBinding() {
		return { asyncLocalStorage };
	}
	setAsyncContextStrategy({
		withScope,
		withSetScope,
		withSetIsolationScope,
		withIsolationScope,
		getCurrentScope,
		getIsolationScope,
		getActiveSpan: getActiveSpan$2,
		withActiveSpan: withActiveSpan$1,
		getTracingChannelBinding
	});
	const ctxManager = new BugTrackAsyncLocalStorageContextManager(asyncLocalStorage);
	api.context.setGlobalContextManager(ctxManager);
	return ctxManager.getAsyncLocalStorageLookup();
}
/**
* OpenTelemetry only knows about SAMPLED or NONE decision,
* but for us it is important to differentiate between unset and unsampled.
*
* Both of these are identified as `traceFlags === TracegFlags.NONE`,
* but we additionally look at a special trace state to differentiate between them.
*/
function getSamplingDecision(spanContext) {
	const { traceFlags, traceState } = spanContext;
	const sampledNotRecording = traceState ? traceState.get(BUGTRACK_TRACE_STATE_SAMPLED_NOT_RECORDING) === "1" : false;
	if (traceFlags === TraceFlags.SAMPLED) return true;
	if (sampledNotRecording) return false;
	const dscString = traceState ? traceState.get(BUGTRACK_TRACE_STATE_DSC) : void 0;
	const dsc = dscString ? baggageHeaderToDynamicSamplingContext(dscString) : void 0;
	if (dsc?.sampled === "true") return true;
	if (dsc?.sampled === "false") return false;
}
/**
* Registers the `prepareSpanScope` hook on the client.
*
* A remote parent is an incoming trace on the ambient OTel context, set by the propagator. It
* cannot be used as a local parent span. The hook continues its trace through the propagation
* context of a forked scope instead, so the span is created as a root span of the incoming trace,
* like the OpenTelemetry SDK does for remote parents.
*/
function registerPrepareSpanScope(client) {
	client.on("prepareSpanScope", (spanScope) => {
		const { scope, parentSpan } = spanScope;
		if (!parentSpan?.spanContext().isRemote) return;
		const { spanId, traceId, traceState } = parentSpan.spanContext();
		const dsc = getDynamicSamplingContextFromSpan(parentSpan);
		const sampleRand = typeof dsc.sample_rand === "string" ? Number(dsc.sample_rand) : void 0;
		const hasIncomingDsc = !!traceState?.get(BUGTRACK_TRACE_STATE_DSC);
		const forkedScope = scope.clone();
		forkedScope.setPropagationContext({
			traceId,
			parentSpanId: spanId,
			sampled: getSamplingDecision(parentSpan.spanContext()),
			dsc: hasIncomingDsc ? dsc : void 0,
			sampleRand: typeof sampleRand === "number" && !Number.isNaN(sampleRand) ? sampleRand : _INTERNAL_safeMathRandom()
		});
		_INTERNAL_setSpanForScope(forkedScope, void 0);
		spanScope.scope = forkedScope;
		spanScope.parentSpan = void 0;
	});
}
// src/client.ts
/**
* The BugTrack Vercel Edge Runtime SDK Client.
*
* @see VercelEdgeClientOptions for documentation on configuration options.
* @see ServerRuntimeClient for usage documentation.
*/
var VercelEdgeClient = class extends ServerRuntimeClient {
	/**
	* Creates a new Vercel Edge Runtime SDK instance.
	* @param options Configuration options for this SDK.
	*/
	constructor(options) {
		applySdkMetadata(options, "vercel-edge");
		options._metadata = options._metadata || {};
		const clientOptions = {
			...options,
			platform: "javascript",
			runtime: options.runtime || { name: "vercel-edge" },
			serverName: options.serverName || process.env.BUGTRACK_NAME,
			_flushInterval: 0
		};
		super(clientOptions);
		registerPrepareSpanScope(this);
	}
	async flush(timeout) {
		await this.traceProvider?.forceFlush();
		return super.flush(timeout);
	}
};
// src/integrations/wintercg-fetch.ts
/**
* Traces outgoing `fetch` requests, records breadcrumbs for them, and attaches trace propagation headers.
*/
const winterCGFetchIntegration = createFetchIntegration({
	name: "WinterCGFetch",
	spanOrigin: "auto.http.fetch"
});
// src/transports/index.ts
const DEFAULT_TRANSPORT_BUFFER_SIZE = 30;
/**
* This is a modified promise buffer that collects tasks until drain is called.
* We need this in the edge runtime because edge function invocations may not share I/O objects, like fetch requests
* and responses, and the normal PromiseBuffer inherently buffers stuff inbetween incoming requests.
*
* A limitation we need to be aware of is that DEFAULT_TRANSPORT_BUFFER_SIZE is the maximum amount of payloads the
* SDK can send for a given edge function invocation.
*/
var IsolatedPromiseBuffer = class {
	constructor(_bufferSize = DEFAULT_TRANSPORT_BUFFER_SIZE) {
		this.$ = [];
		this._taskProducers = [];
		this._bufferSize = _bufferSize;
	}
	/**
	* @inheritdoc
	*/
	add(taskProducer) {
		if (this._taskProducers.length >= this._bufferSize) return Promise.reject(BUGTRACK_BUFFER_FULL_ERROR);
		this._taskProducers.push(taskProducer);
		return Promise.resolve({});
	}
	/**
	* @inheritdoc
	*/
	drain(timeout) {
		const oldTaskProducers = [...this._taskProducers];
		this._taskProducers = [];
		return new Promise((resolve) => {
			const timer = setTimeout(() => {
				if (timeout && timeout > 0) resolve(false);
			}, timeout);
			Promise.all(oldTaskProducers.map((taskProducer) => taskProducer().then(null, () => {}))).then(() => {
				clearTimeout(timer);
				resolve(true);
			});
		});
	}
};
/**
* Creates a Transport that uses the Edge Runtimes native fetch API to send events to BugTrack.
*/
function makeEdgeTransport(options) {
	function makeRequest(request) {
		const requestOptions = {
			body: request.body,
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				...options.headers
			},
			...options.fetchOptions
		};
		return suppressTracing$1(() => {
			return fetch(request.url || options.url, requestOptions).then((response) => {
				return {
					statusCode: response.status,
					headers: {
						"x-bugtrack-rate-limits": response.headers.get("X-BugTrack-Rate-Limits"),
						"retry-after": response.headers.get("Retry-After")
					}
				};
			});
		});
	}
	return createTransport$1(options, makeRequest, new IsolatedPromiseBuffer(options.bufferSize));
}
// src/sdk.ts
const nodeStackParser = createStackParser(nodeStackLineParser());
/** Get the default integrations for the Vercel Edge SDK. */
function getDefaultIntegrations() {
	return [
		dedupeIntegration$1(),
		eventFiltersIntegration$1(),
		functionToStringIntegration$1(),
		conversationIdIntegration(),
		linkedErrorsIntegration$1(),
		winterCGFetchIntegration(),
		consoleIntegration$1(),
		requestDataIntegration$1()
	];
}
/** Inits the BugTrack NextJS SDK on the Edge Runtime. */
function init(userOptions = {}) {
	const options = _INTERNAL_captureOptionsSetByUser(userOptions);
	setOpenTelemetryContextAsyncContextStrategy();
	getCurrentScope$1().update(options.initialScope);
	if (options.defaultIntegrations === void 0) options.defaultIntegrations = getDefaultIntegrations();
	if (options.dsn === void 0) options.dsn = process.env.BUGTRACK_DSN ?? dsnFromBugTrackEnv();
	if (options.tracesSampleRate === void 0 && process.env.BUGTRACK_TRACES_SAMPLE_RATE) {
		const tracesSampleRate = parseFloat(process.env.BUGTRACK_TRACES_SAMPLE_RATE);
		if (isFinite(tracesSampleRate)) options.tracesSampleRate = tracesSampleRate;
	}
	if (options.release === void 0) {
		const detectedRelease = getBugTrackRelease();
		if (detectedRelease !== void 0) options.release = detectedRelease;
	}
	options.environment = options.environment || process.env.BUGTRACK_ENVIRONMENT || getVercelEnv() || process.env.NODE_ENV;
	options.traceLifecycle = options.traceLifecycle ?? getTraceLifecycleFromEnv(process.env.BUGTRACK_TRACE_LIFECYCLE);
	warnIfClientIsActive();
	const client = new VercelEdgeClient({
		...options,
		stackParser: stackParserFromStackParserOptions(options.stackParser || nodeStackParser),
		integrations: getIntegrationsToSetup(options),
		transport: options.transport || makeEdgeTransport
	});
	getCurrentScope$1().setClient(client);
	client.init();
	if (options.enableOpenTelemetrySetup ?? true) setupOtel(client);
	return client;
}
function setupOtel(client) {
	if (client.getOptions().debug) setupOpenTelemetryLogger();
	const provider = new BugTrackTracerProvider();
	trace.setGlobalTracerProvider(provider);
	propagation.setGlobalPropagator(new BugTrackPropagator());
	client.traceProvider = provider;
}
/**
* Setup the OTEL logger to use our own debug logger.
*/
function setupOpenTelemetryLogger() {
	diag.disable();
	diag.setLogger({
		error: debug.error,
		warn: debug.warn,
		info: debug.log,
		debug: debug.log,
		verbose: debug.log
	}, DiagLogLevel.DEBUG);
}
/**
* Returns a release dynamically from environment variables.
*/
function getBugTrackRelease(fallback) {
	if (process.env.BUGTRACK_RELEASE) return process.env.BUGTRACK_RELEASE;
	if (GLOBAL_OBJ.BUGTRACK_RELEASE?.id) return GLOBAL_OBJ.BUGTRACK_RELEASE.id;
	return _INTERNAL_getReleaseFromCommitEnv() || fallback;
}
function getTraceLifecycleFromEnv(envVar) {
	return envVar === "stream" || envVar === "static" ? envVar : void 0;
}
export { SDK_VERSION, SEMANTIC_ATTRIBUTE_BUGTRACK_OP, SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN, SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE, Scope, VercelEdgeClient, addBreadcrumb, addEventProcessor, addIntegration, bindScopeToEmitter, captureCheckIn, captureConsoleIntegration, captureEvent, captureException, captureFeedback, captureMessage, close, consoleIntegration, consoleLoggingIntegration, continueTrace, createConsolaReporter, createLangChainCallbackHandler, createTransport, dedupeIntegration, eventFiltersIntegration, extraErrorDataIntegration, featureFlagsIntegration, flush, functionToStringIntegration, getActiveSpan, getClient, getCurrentScope, getDefaultIntegrations, getGlobalScope, getIsolationScope, getOtlpTracesEndpoint, getRootSpan, getSpanDescendants, getSpanStatusFromHttpCode, getTraceData, getTraceMetaTags, getTunnelPath, growthbookIntegration, handleTunnelRequest, handleTunnelRequestIfMatched, init, instrumentAnthropicAiClient, instrumentCreateReactAgent, instrumentGoogleGenAIClient, instrumentLangChainEmbeddings, instrumentMistralAiClient, instrumentOpenAiClient, instrumentStateGraph, instrumentSupabaseClient, instrumentTypeSafeClient, isEnabled, isInitialized, isTunnelRequest, lastEventId, linkedErrorsIntegration, logger, metrics, moduleMetadataIntegration, openTelemetryIntegration, requestDataIntegration, rewriteFramesIntegration, serveTunnelIntegration, setAttribute, setAttributes, setContext, setConversationId, setCurrentClient, setExtra, setExtras, setHttpStatus, setMeasurement, setTag, setTags, setUser, spanStreamingIntegration, spanToBaggageHeader, spanToJSON, spanToStaticSpanJSON, spanToTraceHeader, startInactiveSpan, startNewTrace, startSpan, startSpanManual, supabaseIntegration, suppressTracing, trpcMiddleware, updateSpanName, winterCGFetchIntegration, withActiveSpan, withIsolationScope, withMonitor, withScope, withStaticSpan, withStreamedSpan, wrapMcpServerWithBugTrack, zodErrorsIntegration };

//# sourceMappingURL=index.js.map