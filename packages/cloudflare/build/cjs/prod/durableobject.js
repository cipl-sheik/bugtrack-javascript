let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_asyncContextStrategy = require("./utils/asyncContextStrategy.js");
const require_instrument = require("./instrument.js");
const require_instrumentDurableObjectHandlers = require("./instrumentations/instrumentDurableObjectHandlers.js");
const require_instrumentEnv = require("./instrumentations/worker/instrumentEnv.js");
const require_options = require("./options.js");
const require_orchestrion_deferred_channels = require("./orchestrion-deferred-channels.js");
const require_sdk = require("./sdk.js");
const require_instrumentContext = require("./utils/instrumentContext.js");
const require_invocationScope = require("./utils/invocationScope.js");
const require_rpcMeta = require("./utils/rpcMeta.js");
const require_index = require("./instrumentations/agents/index.js");
const require_wrapMethodWithBugTrack = require("./wrapMethodWithBugTrack.js");
// src/durableobject.ts
/**
* Constructs a Durable Object instance and instruments its built-in handler methods
* (`fetch`, `alarm`, `webSocketMessage`, `webSocketClose`, `webSocketError`).
*
* This is the shared construction path used by both {@link instrumentDurableObjectWithBugTrack}
* and {@link instrumentAgentWithBugTrack}. It intentionally does NOT apply the RPC prototype-method
* instrumentation — callers apply that last via {@link finalizeWithRpcInstrumentation}, after any
* additional per-instance instrumentation has been layered onto the returned object.
*
* @internal
*/
function constructInstrumentedDurableObject(target, ctx, env, newTarget, optionsCallback, beforeConstruction) {
	require_asyncContextStrategy.setAsyncLocalStorageAsyncContextStrategyForWorker();
	const options = require_options.getFinalOptions(optionsCallback(env), env);
	const context = require_instrumentContext.instrumentContext(ctx);
	const instrumentedEnv = require_instrumentEnv.instrumentEnv(env, options);
	const prototype = newTarget.prototype ?? target.prototype;
	beforeConstruction?.(prototype);
	const cachedFrameworkManagedMethods = frameworkManagedMethodsCache.get(prototype);
	const methodsBeforeConstruction = cachedFrameworkManagedMethods ? void 0 : resolveMethodsBeforeFirstConstruction(prototype);
	const obj = require_invocationScope.withConstructionIsolationScope(() => {
		if (options.cacheClient !== false) {
			require_sdk.init({ ...options });
			require_orchestrion_deferred_channels.flushDeferredChannelEvents();
		}
		return Reflect.construct(target, [context, instrumentedEnv], newTarget);
	}, context);
	const frameworkManagedMethods = resolveFrameworkManagedMethods(prototype, obj, methodsBeforeConstruction, cachedFrameworkManagedMethods);
	require_instrumentDurableObjectHandlers.instrumentDurableObjectHandlers(obj, options, context);
	return {
		obj,
		options,
		context,
		frameworkManagedMethods
	};
}
const frameworkManagedMethodsCache = /* @__PURE__ */ new WeakMap();
const methodsBeforeFirstConstructionCache = /* @__PURE__ */ new WeakMap();
/**
* Collects the prototype's methods as they were before any instance was constructed.
*
* A constructor can throw after a framework has already installed its wrappers (the `agents` SDK
* wraps `@callable()` methods before storage initialization, which can fail). The next construction
* would then see those wrappers as the originals and treat the methods as unmanaged, so the methods
* collected on the first attempt are kept until a construction succeeds.
*/
function resolveMethodsBeforeFirstConstruction(prototype) {
	let methods = methodsBeforeFirstConstructionCache.get(prototype);
	if (!methods) {
		methods = resolvePrototypeMethods(prototype);
		methodsBeforeFirstConstructionCache.set(prototype, methods);
	}
	return methods;
}
/**
* Collects the methods visible from a prototype, using normal property lookup precedence.
* Methods inherited from `Object.prototype` are excluded because they cannot be Durable Object RPC methods.
*/
function resolvePrototypeMethods(prototype) {
	const methods = /* @__PURE__ */ new Map();
	for (let current = prototype; current && current !== Object.prototype; current = Object.getPrototypeOf(current)) for (const name of Object.getOwnPropertyNames(current)) {
		if (name === "constructor" || methods.has(name)) continue;
		const descriptor = Object.getOwnPropertyDescriptor(current, name);
		if (descriptor && typeof descriptor.value === "function") methods.set(name, descriptor.value);
	}
	return methods;
}
/**
* Finds methods that a framework replaced while constructing the first instance.
*
* Some frameworks register methods by function identity, so replacing one of their wrappers would
* break dispatch. The result is cached because frameworks commonly install their wrappers only
* once; later constructions would no longer reveal which methods they manage.
*/
function resolveFrameworkManagedMethods(prototype, obj, methodsBeforeConstruction, cached) {
	if (cached) return cached;
	const methodsAfterConstruction = resolvePrototypeMethods(Object.getPrototypeOf(obj));
	const managed = /* @__PURE__ */ new Set();
	for (const [name, method] of methodsAfterConstruction) {
		const before = methodsBeforeConstruction?.get(name);
		if (before && before !== method) managed.add(name);
	}
	frameworkManagedMethodsCache.set(prototype, managed);
	methodsBeforeFirstConstructionCache.delete(prototype);
	return managed;
}
/**
* Method names the runtime never dispatches over RPC, so wrapping them buys no tracing.
*
* Mirrors `isReservedName` in workerd (`src/workerd/api/worker-rpc.c++`): the runtime rejects these
* before any property lookup happens. `fetch`, `alarm` and the `webSocket*` handlers are also
* instrumented per-instance as own properties, and `constructor` is on every prototype.
*/
const RESERVED_RPC_METHOD_NAMES = /* @__PURE__ */ new Set([
	"constructor",
	"fetch",
	"connect",
	"alarm",
	"webSocketMessage",
	"webSocketClose",
	"webSocketError",
	"dup"
]);
const rpcInstanceStates = /* @__PURE__ */ new WeakMap();
/**
* Instruments a constructed Durable Object's RPC methods.
*
* RPC methods are wrapped on the prototype because Cloudflare dispatches them with the Durable
* Object instance as the receiver. This preserves native private-field access and keeps the methods
* visible to Cloudflare's RPC dispatcher. Built-in handlers, Agent handlers, and methods managed by
* another framework are left untouched.
*
* Call this after all per-instance instrumentation has been applied.
*
* @param obj The constructed Durable Object instance.
* @param options The resolved SDK options for this instance.
* @param context The instrumented execution context for this instance.
* @param excludedMethods Method names owned by another framework and therefore not safe to wrap.
* @returns The same Durable Object instance, with eligible prototype methods instrumented.
* @internal
*/
function finalizeWithRpcInstrumentation(obj, options, context, excludedMethods) {
	rpcInstanceStates.set(obj, {
		options,
		context
	});
	instrumentPrototypeRpcMethods(obj, excludedMethods);
	return obj;
}
/**
* Returns a prototype method when it is eligible for RPC instrumentation.
*/
function getRpcMethodDescriptor(obj, prototype, methodName, excludedMethods) {
	if (RESERVED_RPC_METHOD_NAMES.has(methodName) || Object.prototype.hasOwnProperty.call(obj, methodName) || excludedMethods?.has(methodName)) return;
	const descriptor = Object.getOwnPropertyDescriptor(prototype, methodName);
	if (!descriptor || typeof descriptor.value !== "function" || require_instrument.getInstrumented(descriptor.value)) return;
	return descriptor;
}
const lockedRpcMethodWrappers = /* @__PURE__ */ new WeakMap();
/**
* Wraps eligible methods on the instance's prototype chain once per class.
*/
function instrumentPrototypeRpcMethods(obj, excludedMethods) {
	const instancePrototype = Object.getPrototypeOf(obj);
	let lockedWrappers = instancePrototype ? lockedRpcMethodWrappers.get(instancePrototype) : void 0;
	const seenNames = /* @__PURE__ */ new Set();
	let prototype = instancePrototype;
	while (prototype && prototype !== Object.prototype) {
		for (const methodName of Object.getOwnPropertyNames(prototype)) {
			const isOverridden = seenNames.has(methodName);
			seenNames.add(methodName);
			const descriptor = getRpcMethodDescriptor(obj, prototype, methodName, excludedMethods);
			if (!descriptor) continue;
			if (!descriptor.writable && !descriptor.configurable) {
				if (!isOverridden && !(lockedWrappers && Object.prototype.hasOwnProperty.call(lockedWrappers, methodName))) {
					if (!lockedWrappers) {
						lockedWrappers = Object.create(instancePrototype);
						lockedRpcMethodWrappers.set(instancePrototype, lockedWrappers);
					}
					const wrapped = createRpcPrototypeWrapper(methodName, descriptor.value);
					Object.defineProperty(lockedWrappers, methodName, {
						...descriptor,
						value: wrapped
					});
					require_instrument.markAsInstrumented(wrapped);
				}
				continue;
			}
			const wrapped = createRpcPrototypeWrapper(methodName, descriptor.value);
			try {
				Object.defineProperty(prototype, methodName, {
					...descriptor,
					value: wrapped
				});
			} catch {}
			require_instrument.markAsInstrumented(wrapped);
		}
		prototype = Object.getPrototypeOf(prototype);
	}
	if (lockedWrappers) Reflect.setPrototypeOf(obj, lockedWrappers);
}
/**
* Returns the instance's instrumented wrapper for an RPC method, creating it on first use.
*/
function getInstrumentedRpcMethod(state, methodName, originalMethod) {
	const instrumentedMethods = state.instrumentedMethods ?? (state.instrumentedMethods = /* @__PURE__ */ new Map());
	let instrumented = instrumentedMethods.get(methodName);
	if (!instrumented) {
		instrumented = require_wrapMethodWithBugTrack.wrapMethodWithBugTrack({
			options: state.options,
			context: state.context,
			spanName: (rpcMeta) => rpcMeta ? methodName : void 0,
			spanOp: _bugtrack_conventions_op.RPC,
			origin: "auto.faas.cloudflare.durable_object"
		}, originalMethod, void 0, true);
		instrumentedMethods.set(methodName, instrumented);
	}
	return instrumented;
}
/**
* Creates a prototype wrapper that instruments external RPC calls.
*
* The wrapper looks up SDK state from its receiver, allowing one prototype function to serve every
* instance. A call carrying BugTrack metadata continues that trace in an `rpc` span. A call without it
* still gets a client, so its errors, logs and metrics are captured, but no span. Calls the instance
* makes to its own methods run the original method directly. The original function name and arity
* are preserved because frameworks may inspect them for dispatch. With `isAsync`, the wrapper is an
* async function, for frameworks that check `instanceof AsyncFunction`.
*/
function createRpcPrototypeWrapper(methodName, originalMethod, isAsync = false) {
	const invoke = function(...args) {
		const traced = require_rpcMeta.hasRpcMeta(args);
		if (!traced && (0, _bugtrack_core.getIsolationScope)() !== (0, _bugtrack_core.getDefaultIsolationScope)()) return Reflect.apply(originalMethod, this, args);
		const state = (0, _bugtrack_core.isObjectLike)(this) ? rpcInstanceStates.get(this) : void 0;
		if (!state) return Reflect.apply(originalMethod, this, args);
		const instrumented = getInstrumentedRpcMethod(state, methodName, originalMethod);
		if (traced) return Reflect.apply(instrumented, this, args);
		return (0, _bugtrack_core.startNewTrace)(() => Reflect.apply(instrumented, this, args));
	};
	const wrapper = isAsync ? async function(...args) {
		return Reflect.apply(invoke, this, args);
	} : invoke;
	Object.defineProperties(wrapper, {
		name: {
			value: originalMethod.name,
			configurable: true
		},
		length: {
			value: originalMethod.length,
			configurable: true
		}
	});
	return wrapper;
}
/**
* Instruments a Durable Object class to capture errors and performance data.
*
* Instruments the following methods by default:
* - fetch
* - alarm
* - webSocketMessage
* - webSocketClose
* - webSocketError
*
* RPC methods (prototype methods) are instrumented too: an incoming trace continues into them, and
* errors, logs and metrics are captured whether or not the caller propagates a trace.
*
* @param optionsCallback Function that returns the options for the SDK initialization.
* @param DurableObjectClass The Durable Object class to instrument.
* @returns The instrumented Durable Object class.
*
* @example
* ```ts
* class MyDurableObjectBase extends DurableObject {
*   constructor(ctx: DurableObjectState, env: Env) {
*     super(ctx, env);
*   }
* }
*
* export const MyDurableObject = instrumentDurableObjectWithBugTrack(
*   env => ({
*     dsn: env.BUGTRACK_DSN,
*     tracesSampleRate: 1.0,
*   }),
*   MyDurableObjectBase,
* );
* ```
*/
function instrumentDurableObjectWithBugTrack(optionsCallback, DurableObjectClass) {
	const InstrumentedClass = new Proxy(DurableObjectClass, { construct(target, [ctx, env], newTarget) {
		const { obj, options, context, frameworkManagedMethods } = constructInstrumentedDurableObject(target, ctx, env, newTarget, optionsCallback);
		return finalizeWithRpcInstrumentation(obj, options, context, frameworkManagedMethods);
	} });
	require_instrument.markAsInstrumented(InstrumentedClass);
	return InstrumentedClass;
}
/**
* Instruments a Cloudflare [`agents`](https://www.npmjs.com/package/agents) Agent class with BugTrack.
*
* An `Agent` is a Durable Object under the hood, so this applies the same instrumentation as
* {@link instrumentDurableObjectWithBugTrack} (request transactions, `alarm`, WebSocket handlers, RPC
* trace propagation, SQL spans) and additionally captures Agent-specific telemetry via
* `instrumentCloudflareAgent`:
*
* - **Callable RPC spans** — a span (op `rpc`) for each `@callable()` method invoked over WebSocket.
* - **Breadcrumbs** — for every Agent observability event (`rpc`, `state:update`, `connect`,
*   `disconnect`, `schedule:*`, `queue:*`, `workflow:*`, `email:*`, `mcp:*`, ...).
*
* Cloudflare Workers cannot auto-instrument, so the Agent class must be wrapped manually.
*
* @param optionsCallback Function that returns the options for the SDK initialization.
* @param AgentClass The Agent class to instrument.
* @returns The instrumented Agent class.
*
* @example
* ```ts
* import { Agent, callable, routeAgentRequest } from 'agents';
* import * as BugTrack from '@bugtrack/cloudflare';
*
* class MyAgentBase extends Agent<Env> {
*   @callable()
*   async greet(name: string): Promise<string> {
*     return `Hello, ${name}!`;
*   }
* }
*
* export const MyAgent = BugTrack.instrumentAgentWithBugTrack(
*   env => ({
*     dsn: env.BUGTRACK_DSN,
*     tracesSampleRate: 1.0,
*   }),
*   MyAgentBase,
* );
* ```
*/
function instrumentAgentWithBugTrack(optionsCallback, AgentClass) {
	const InstrumentedClass = new Proxy(AgentClass, { construct(target, [ctx, env], newTarget) {
		const { obj, options, context, frameworkManagedMethods } = constructInstrumentedDurableObject(target, ctx, env, newTarget, optionsCallback, wrapAgentMethodsBeforeConstruction);
		require_index.instrumentCloudflareAgent(obj);
		return finalizeWithRpcInstrumentation(obj, options, context, frameworkManagedMethods);
	} });
	require_instrument.markAsInstrumented(InstrumentedClass);
	return InstrumentedClass;
}
const AsyncFunction = Object.getPrototypeOf(async function() {}).constructor;
const agentPrototypesWrappedBeforeConstruction = /* @__PURE__ */ new WeakSet();
/**
* Wraps the Agent subclass's own methods for RPC before the `agents` SDK wraps them.
*
* During construction, the Agent replaces these methods with wrappers that it tracks by identity
* (`_autoWrapCustomMethods`), so they cannot be wrapped afterwards. Without an RPC wrapper, a method
* entered over RPC runs on the default isolation scope, and a base Agent method it calls
* (`keepAliveWhile`, for example) looks like a new incoming RPC call. Wrapping first puts the RPC
* wrapper under the Agent's. This selects the methods the Agent wraps, except `@callable()` methods,
* which the Agent registers by identity.
*/
function wrapAgentMethodsBeforeConstruction(prototype) {
	if (agentPrototypesWrappedBeforeConstruction.has(prototype)) return;
	agentPrototypesWrappedBeforeConstruction.add(prototype);
	let agentPrototype = prototype;
	while (agentPrototype && !Object.prototype.hasOwnProperty.call(agentPrototype, "_autoWrapCustomMethods")) agentPrototype = Object.getPrototypeOf(agentPrototype);
	const isCallable = agentPrototype && Reflect.get(agentPrototype, "_isCallable");
	if (!agentPrototype || typeof isCallable !== "function") return;
	const baseMethods = /* @__PURE__ */ new Set();
	for (let current = agentPrototype; current; current = Object.getPrototypeOf(current)) Object.getOwnPropertyNames(current).forEach((name) => baseMethods.add(name));
	const seen = /* @__PURE__ */ new Set();
	for (let current = prototype; current && current !== agentPrototype; current = Object.getPrototypeOf(current)) for (const name of Object.getOwnPropertyNames(current)) {
		if (seen.has(name)) continue;
		seen.add(name);
		const descriptor = Object.getOwnPropertyDescriptor(current, name);
		const method = descriptor?.value;
		if (!descriptor || typeof method !== "function" || baseMethods.has(name) || name.startsWith("_") || RESERVED_RPC_METHOD_NAMES.has(name) || require_instrument.getInstrumented(method) || Reflect.apply(isCallable, { [name]: method }, [name])) continue;
		const wrapped = createRpcPrototypeWrapper(name, method, method instanceof AsyncFunction);
		try {
			Object.defineProperty(current, name, {
				...descriptor,
				value: wrapped
			});
		} catch {
			continue;
		}
		require_instrument.markAsInstrumented(wrapped);
	}
}
exports.constructInstrumentedDurableObject = constructInstrumentedDurableObject;
exports.finalizeWithRpcInstrumentation = finalizeWithRpcInstrumentation;
exports.instrumentAgentWithBugTrack = instrumentAgentWithBugTrack;
exports.instrumentDurableObjectWithBugTrack = instrumentDurableObjectWithBugTrack;

//# sourceMappingURL=durableobject.js.map