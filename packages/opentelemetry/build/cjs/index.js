Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") {
		for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
			desc = __getOwnPropDesc(from, key);
			__defProp(to, key, {
				get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
				enumerable: !desc || desc.enumerable
			});
		}
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
let _bugtrack_core = require("@bugtrack/core");
let _opentelemetry_api = require("@opentelemetry/api");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let node_async_hooks = require("node:async_hooks");
_opentelemetry_api = __toESM(_opentelemetry_api);
// src/constants.ts
const BUGTRACK_TRACE_STATE_DSC = "bugtrack.dsc";
const BUGTRACK_TRACE_STATE_SAMPLED_NOT_RECORDING = "bugtrack.sampled_not_recording";
const BUGTRACK_SCOPES_CONTEXT_KEY = /* @__PURE__ */ (0, _opentelemetry_api.createContextKey)("bugtrack_scopes");
const BUGTRACK_FORK_ISOLATION_SCOPE_CONTEXT_KEY = /* @__PURE__ */ (0, _opentelemetry_api.createContextKey)("bugtrack_fork_isolation_scope");
const BUGTRACK_FORK_SET_SCOPE_CONTEXT_KEY = /* @__PURE__ */ (0, _opentelemetry_api.createContextKey)("bugtrack_fork_set_scope");
const BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY = /* @__PURE__ */ (0, _opentelemetry_api.createContextKey)("bugtrack_fork_set_isolation_scope");
// src/utils/contextData.ts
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
	scope.refs[SCOPE_CONTEXT_FIELD] = (0, _bugtrack_core.makeWeakRef)(context);
}
/**
* Get the context related to a scope.
* Returns undefined if the context has been garbage collected (when WeakRef is used).
*/
function getContextFromScope(scope) {
	return (0, _bugtrack_core.derefWeakRef)(scope.refs[SCOPE_CONTEXT_FIELD]);
}
// src/utils/TraceState.ts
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
// src/utils/makeTraceState.ts
/**
* Generate a TraceState for the given data.
*/
function makeTraceState({ dsc, sampled }) {
	const dscString = dsc ? (0, _bugtrack_core.dynamicSamplingContextToBugTrackBaggageHeader)(dsc) : void 0;
	const traceStateBase = new TraceState();
	const traceStateWithDsc = dscString ? traceStateBase.set(BUGTRACK_TRACE_STATE_DSC, dscString) : traceStateBase;
	return sampled === false ? traceStateWithDsc.set(BUGTRACK_TRACE_STATE_SAMPLED_NOT_RECORDING, "1") : traceStateWithDsc;
}
// src/propagator.ts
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
		if (ctx !== _opentelemetry_api.context.active()) {
			(0, _bugtrack_core.consoleSandbox)(() => {
				console.warn("BugTrackPropagator: Injecting trace data of a different context than the active one is not supported. Skipping injection.");
			});
			return;
		}
		if ((0, _bugtrack_core.isTracingSuppressed)()) return;
		const { propagateTraceparent } = (0, _bugtrack_core.getClient)()?.getOptions() ?? {};
		const { "bugtrack-trace": bugtrackTrace, baggage, traceparent } = (0, _bugtrack_core.getTraceData)({ propagateTraceparent });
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
	const { traceId, parentSpanId, sampled, dsc } = (0, _bugtrack_core.propagationContextFromHeaders)(bugtrackTrace, baggage);
	const client = (0, _bugtrack_core.getClient)();
	const incomingDsc = (0, _bugtrack_core.baggageHeaderToDynamicSamplingContext)(baggage);
	if (!parentSpanId || client && !(0, _bugtrack_core.shouldContinueTrace)(client, incomingDsc?.org_id)) return ctx;
	const spanContext = generateRemoteSpanContext({
		traceId,
		spanId: parentSpanId,
		sampled,
		dsc
	});
	return _opentelemetry_api.trace.setSpanContext(ctx, spanContext);
}
/**
* Build a context that continues an incoming trace as a remote active span, with scopes ensured.
* Returns the context so it can be used to implement an OpenTelemetry propagator's `extract`.
*/
function getContextWithRemoteActiveSpanAndScopes(ctx, options) {
	const ctxWithRemoteSpan = getContextWithRemoteActiveSpan(ctx, options);
	return ensureScopesOnContext(ctxWithRemoteSpan, _opentelemetry_api.trace.getSpanContext(ctxWithRemoteSpan) !== void 0);
}
function ensureScopesOnContext(ctx, isContinuingTrace) {
	const scopes = getScopesFromContext(ctx);
	const scope = scopes ? scopes.scope : (0, _bugtrack_core.getCurrentScope)().clone();
	if (!scopes && !isContinuingTrace) {
		const propagationContext = scope.getPropagationContext();
		scope.setPropagationContext({
			...propagationContext,
			traceId: (0, _bugtrack_core.generateTraceId)(),
			sampleRand: (0, _bugtrack_core._INTERNAL_safeMathRandom)()
		});
	}
	return setScopesOnContext(ctx, {
		scope,
		isolationScope: scopes ? scopes.isolationScope : (0, _bugtrack_core.getIsolationScope)()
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
		traceFlags: sampled ? _opentelemetry_api.TraceFlags.SAMPLED : _opentelemetry_api.TraceFlags.NONE,
		traceState
	};
}
// src/utils/suppressTracing.ts
const SUPPRESS_TRACING_KEY = /* @__PURE__ */ (0, _opentelemetry_api.createContextKey)("OpenTelemetry SDK Context Key SUPPRESS_TRACING");
/** Whether tracing is suppressed in the given context. */
function isTracingSuppressed(context) {
	return context.getValue(SUPPRESS_TRACING_KEY) === true;
}
// src/utils/convertSpanLinkType.ts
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
// src/tracer.ts
var BugTrackTracer = class {
	/** @inheritdoc */
	startSpan(name, options = {}, ctx) {
		const parentContext = ctx || _opentelemetry_api.context.active();
		const parentSpanCandidate = options.root ? void 0 : _opentelemetry_api.trace.getSpan(parentContext);
		const parentSpan = parentSpanCandidate && (0, _opentelemetry_api.isSpanContextValid)(parentSpanCandidate.spanContext()) ? parentSpanCandidate : void 0;
		if (isTracingSuppressed(parentContext)) return this._createNonRecordingSpan(parentSpan);
		const span = this._startBugTrackSpan(name, options, parentSpan, ctx !== void 0);
		(0, _bugtrack_core.markSpanAsTracerProviderSpan)(span);
		return span;
	}
	startActiveSpan(name, optionsOrFn, contextOrFn, fn) {
		const options = typeof optionsOrFn === "function" ? {} : optionsOrFn;
		const explicitCtx = typeof contextOrFn === "function" || contextOrFn === void 0 ? void 0 : contextOrFn;
		const ctx = explicitCtx ?? _opentelemetry_api.context.active();
		const callback = typeof optionsOrFn === "function" ? optionsOrFn : typeof contextOrFn === "function" ? contextOrFn : fn;
		const span = this.startSpan(name, options, explicitCtx);
		const capturedIsolationScope = (0, _bugtrack_core.getCapturedScopesOnSpan)(span).isolationScope;
		const withCapturedIsolationScope = (contextToFork) => capturedIsolationScope ? contextToFork.setValue(BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY, capturedIsolationScope) : contextToFork;
		if ((0, _bugtrack_core.spanIsIgnored)(span) && this._hasParentSpan(options, explicitCtx)) return _opentelemetry_api.context.with(withCapturedIsolationScope(ctx), () => callback(span));
		return _opentelemetry_api.context.with(withCapturedIsolationScope(_opentelemetry_api.trace.setSpan(ctx, span)), () => {
			if (_opentelemetry_api.trace.getSpan(_opentelemetry_api.context.active()) !== span) return (0, _bugtrack_core.withScope)((scope) => {
				(0, _bugtrack_core._INTERNAL_setSpanForScope)(scope, span);
				return callback(span);
			});
			(0, _bugtrack_core._INTERNAL_setSpanForScope)((0, _bugtrack_core.getCurrentScope)(), span);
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
		const parentSpan = explicitCtx ? _opentelemetry_api.trace.getSpan(explicitCtx) : (0, _bugtrack_core.getActiveSpan)();
		return !!parentSpan && (0, _opentelemetry_api.isSpanContextValid)(parentSpan.spanContext());
	}
	_startBugTrackSpan(name, options, parentSpan, hasExplicitContext) {
		const bugtrackOptions = {
			name,
			attributes: options.attributes || {},
			links: convertSpanLinkType(options.links),
			startTime: options.startTime != null ? (0, _bugtrack_core.otelTimeInputToSeconds)(options.startTime) : void 0
		};
		if (options.kind) bugtrackOptions.attributes[_bugtrack_conventions_attributes.BUGTRACK_KIND] = (0, _bugtrack_core.spanKindToName)(options.kind);
		if (options.root) return (0, _bugtrack_core.startNewTrace)(() => (0, _bugtrack_core.startInactiveSpan)({
			...bugtrackOptions,
			parentSpan: null
		}));
		if (parentSpan) return (0, _bugtrack_core.startInactiveSpan)({
			...bugtrackOptions,
			parentSpan
		});
		return (0, _bugtrack_core.startInactiveSpan)({
			...bugtrackOptions,
			parentSpan: hasExplicitContext ? null : void 0
		});
	}
	_createNonRecordingSpan(parentSpan) {
		const traceId = parentSpan?.spanContext().traceId ?? (0, _bugtrack_core.getCurrentScope)().getPropagationContext().traceId;
		const span = new _bugtrack_core.BugTrackNonRecordingSpan({ traceId });
		if (parentSpan) (0, _bugtrack_core.addChildSpanToSpan)(parentSpan, span);
		(0, _bugtrack_core.setCapturedScopesOnSpan)(span, (0, _bugtrack_core.getCurrentScope)(), (0, _bugtrack_core.getIsolationScope)());
		return span;
	}
};
// src/tracerProvider.ts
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
// src/utils/buildContextWithBugTrackScopes.ts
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
	const currentScope = currentScopes?.scope || (0, _bugtrack_core.getCurrentScope)();
	const currentIsolationScope = currentScopes?.isolationScope || (0, _bugtrack_core.getIsolationScope)();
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
// src/asyncLocalStorageContextManager.ts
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
		return this._asyncLocalStorage.getStore() ?? _opentelemetry_api.ROOT_CONTEXT;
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
// src/trace.ts
/**
* Forks the current scope and sets the provided span as active span in the context of the provided callback. Can be
* passed `null` to start an entirely new span tree.
*
* @param span Spans started in the context of the provided callback will be children of this span. If `null` is passed,
* spans started within the callback will be root spans.
* @param callback Execution context in which the provided span will be active. Is passed the newly forked scope.
* @returns the value returned from the provided callback function.
*/
function withActiveSpan(span, callback) {
	const newContextWithActiveSpan = span ? _opentelemetry_api.trace.setSpan(_opentelemetry_api.context.active(), span) : _opentelemetry_api.trace.deleteSpan(_opentelemetry_api.context.active());
	return _opentelemetry_api.context.with(newContextWithActiveSpan, () => {
		const scope = (0, _bugtrack_core.getCurrentScope)();
		(0, _bugtrack_core._INTERNAL_setSpanForScope)(scope, span ?? void 0);
		return callback(scope);
	});
}
// src/utils/getActiveSpan.ts
/**
* Returns the currently active span, or the active span of the given scope's context.
*
* Spans with an invalid span context (e.g. a malformed incoming trace/span id put on the context by
* a propagator) are ignored, matching the OTel SDK tracer, so consumers start a fresh trace instead
* of continuing a broken one.
*/
function getActiveSpan(scope) {
	const span = scope ? getSpanFromScope(scope) : _opentelemetry_api.trace.getActiveSpan();
	return span && (0, _opentelemetry_api.isSpanContextValid)(span.spanContext()) ? span : void 0;
}
function getSpanFromScope(scope) {
	const ctx = getContextFromScope(scope);
	return ctx ? _opentelemetry_api.trace.getSpan(ctx) : void 0;
}
// src/asyncContextStrategy.ts
/**
* Sets the async context strategy to use follow the OTEL context under the hood.
* We handle forking a hub inside of our custom OTEL Context Manager (./otelContextManager.ts)
*/
function setOpenTelemetryContextAsyncContextStrategy() {
	const asyncLocalStorage = (0, _bugtrack_core.getAsyncContextStrategy)((0, _bugtrack_core.getMainCarrier)()).getTracingChannelBinding?.()?.asyncLocalStorage ?? new node_async_hooks.AsyncLocalStorage();
	function getScopes() {
		const scopes = getScopesFromContext(_opentelemetry_api.context.active());
		if (scopes) return scopes;
		return {
			scope: (0, _bugtrack_core.getDefaultCurrentScope)(),
			isolationScope: (0, _bugtrack_core.getDefaultIsolationScope)()
		};
	}
	function withScope(callback) {
		const ctx = _opentelemetry_api.context.active();
		return _opentelemetry_api.context.with(ctx, () => {
			return callback(getCurrentScope());
		});
	}
	function withSetScope(scope, callback) {
		const ctx = getContextFromScope(scope) || _opentelemetry_api.context.active();
		return _opentelemetry_api.context.with(ctx.setValue(BUGTRACK_FORK_SET_SCOPE_CONTEXT_KEY, scope), () => {
			return callback(scope);
		});
	}
	function withIsolationScope(callback) {
		const ctx = _opentelemetry_api.context.active();
		return _opentelemetry_api.context.with(ctx.setValue(BUGTRACK_FORK_ISOLATION_SCOPE_CONTEXT_KEY, true), () => {
			const scope = getCurrentScope();
			if (!(0, _bugtrack_core.isContinuingTrace)(scope.getPropagationContext())) scope.setPropagationContext({
				traceId: (0, _bugtrack_core.generateTraceId)(),
				sampleRand: (0, _bugtrack_core._INTERNAL_safeMathRandom)()
			});
			return callback(getIsolationScope());
		});
	}
	function withSetIsolationScope(isolationScope, callback) {
		const ctx = _opentelemetry_api.context.active();
		return _opentelemetry_api.context.with(ctx.setValue(BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY, isolationScope), () => {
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
	(0, _bugtrack_core.setAsyncContextStrategy)({
		withScope,
		withSetScope,
		withSetIsolationScope,
		withIsolationScope,
		getCurrentScope,
		getIsolationScope,
		getActiveSpan,
		withActiveSpan,
		getTracingChannelBinding
	});
	const ctxManager = new BugTrackAsyncLocalStorageContextManager(asyncLocalStorage);
	_opentelemetry_api.context.setGlobalContextManager(ctxManager);
	return ctxManager.getAsyncLocalStorageLookup();
}
// src/utils/getSamplingDecision.ts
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
	if (traceFlags === _opentelemetry_api.TraceFlags.SAMPLED) return true;
	if (sampledNotRecording) return false;
	const dscString = traceState ? traceState.get(BUGTRACK_TRACE_STATE_DSC) : void 0;
	const dsc = dscString ? (0, _bugtrack_core.baggageHeaderToDynamicSamplingContext)(dscString) : void 0;
	if (dsc?.sampled === "true") return true;
	if (dsc?.sampled === "false") return false;
}
// src/prepareSpanScope.ts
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
		const dsc = (0, _bugtrack_core.getDynamicSamplingContextFromSpan)(parentSpan);
		const sampleRand = typeof dsc.sample_rand === "string" ? Number(dsc.sample_rand) : void 0;
		const hasIncomingDsc = !!traceState?.get(BUGTRACK_TRACE_STATE_DSC);
		const forkedScope = scope.clone();
		forkedScope.setPropagationContext({
			traceId,
			parentSpanId: spanId,
			sampled: getSamplingDecision(parentSpan.spanContext()),
			dsc: hasIncomingDsc ? dsc : void 0,
			sampleRand: typeof sampleRand === "number" && !Number.isNaN(sampleRand) ? sampleRand : (0, _bugtrack_core._INTERNAL_safeMathRandom)()
		});
		(0, _bugtrack_core._INTERNAL_setSpanForScope)(forkedScope, void 0);
		spanScope.scope = forkedScope;
		spanScope.parentSpan = void 0;
	});
}
exports.BugTrackAsyncLocalStorageContextManager = BugTrackAsyncLocalStorageContextManager;
exports.BugTrackPropagator = BugTrackPropagator;
exports.BugTrackTracerProvider = BugTrackTracerProvider;
exports.getScopesFromContext = getScopesFromContext;
exports.registerPrepareSpanScope = registerPrepareSpanScope;
exports.setOpenTelemetryContextAsyncContextStrategy = setOpenTelemetryContextAsyncContextStrategy;

//# sourceMappingURL=index.js.map