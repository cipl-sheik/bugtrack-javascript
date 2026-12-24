const require_runtime = require("../_virtual/_rolldown/runtime.js");
let node_diagnostics_channel = require("node:diagnostics_channel");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
let _bugtrack_server_utils_orchestrion_config = require("@bugtrack/server-utils/orchestrion/config");
const require_debug_build = require("../debug-build.js");
const require_helpers = require("../helpers.js");
const require_cron_monitoring = require("./cron-monitoring.js");
const require_helpers$1 = require("./helpers.js");
const require_wrap_components = require("./wrap-components.js");
const require_wrap_handlers = require("./wrap-handlers.js");
const require_wrap_route = require("./wrap-route.js");
node_diagnostics_channel = require_runtime.__toESM(node_diagnostics_channel);
// src/integrations/orchestrion-subscriber.ts
const NOOP = () => {};
/**
* Subscribe to a decorator channel (`Injectable`/`Catch`).
*
* The orchestrion transform targets the decorator's inner arrow, so `start`
* receives the decorated class as `arguments[0]`. There is no span around the
* decorator itself; `patch` installs the prototype-method proxies that open
* spans later.
*/
function subscribeDecoratorChannel(channelName, patch) {
	node_diagnostics_channel.tracingChannel(channelName).subscribe({
		start(data) {
			const target = data.arguments?.[0];
			if (target) patch(target);
		},
		end: NOOP,
		asyncStart: NOOP,
		asyncEnd: NOOP,
		error: NOOP
	});
}
/**
* Wrap the method decorator the factory returns so it replaces
* `descriptor.value` with a wrapped handler before delegating to the
* original decorator.
*/
function makeMethodDecorator(original, wrapHandler) {
	return function(...args) {
		require_wrap_handlers.patchMethodDescriptor(args[0], args[1], args[2], wrapHandler);
		return original.apply(this, args);
	};
}
/**
* Wrap the class decorator `@Processor` returns so it patches
* `target.prototype.process` before delegating.
*/
function makeProcessorDecorator(original, queueName) {
	return function(...args) {
		require_wrap_handlers.patchProcessorTarget(args[0], queueName);
		return original.apply(this, args);
	};
}
/**
* Subscribe to a decorator-factory channel. `end` reassigns `data.result` (the
* decorator the factory returns) with a wrapped version -> `traceSync` returns
* whatever `end` leaves there. `wrap` receives the original decorator and the
* channel context (for the factory's args, e.g. the BullMQ queue name).
*/
function subscribeFactoryDecorator(channelName, wrap) {
	node_diagnostics_channel.tracingChannel(channelName).subscribe({
		start: NOOP,
		end(data) {
			const decorator = data.result;
			if (typeof decorator === "function" && !require_helpers$1.isWrapped(decorator)) {
				const wrapped = wrap(decorator, data);
				require_helpers$1.markWrapped(wrapped);
				data.result = wrapped;
			}
		},
		asyncStart: NOOP,
		asyncEnd: NOOP,
		error: NOOP
	});
}
/**
* Whether Nest answers `exception` with the status of the exception, and that status is below 500.
*
* This asks the filter, because an error with a `statusCode` can still get a 500 response (e.g. an `AxiosError`).
*/
function isAnsweredBelow500(filter, exception) {
	return (0, _bugtrack_core.isObjectLike)(filter) && typeof filter.isHttpError === "function" && !!filter.isHttpError(exception) && (0, _bugtrack_core.isObjectLike)(exception) && Number(exception.statusCode) < 500;
}
/**
* Subscribe to a channel on one of Nest's default exception filters and report the exception it receives as
* `arguments[0]`. Nest still logs the exception and writes the response.
*/
function subscribeDefaultFilterChannel(channelName, mechanismType, shouldIgnore = () => false) {
	node_diagnostics_channel.tracingChannel(channelName).subscribe({
		start(data) {
			try {
				const exception = data.arguments[0];
				if (require_helpers.isExpectedError(exception) || require_helpers.filterReportsExceptions(data.self) || shouldIgnore(data.self, exception)) return;
				(0, _bugtrack_core.captureException)(exception, { mechanism: {
					handled: false,
					type: mechanismType
				} });
			} catch (e) {
				require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error("[Nest] Failed to capture an unhandled exception:", e);
			}
		},
		end: NOOP,
		asyncStart: NOOP,
		asyncEnd: NOOP,
		error: NOOP
	});
}
/**
* Subscribe to the diagnostics_channels the orchestrion code transform
* injects into `@nestjs/*` modules.
*
* Opens the same spans as the OTel `Nest` instrumentation, only with
* different origin.
*
* Called from `nestIntegration`'s `setupOnce` when orchestrion is active.
*/
function subscribeToNestChannels() {
	if (!node_diagnostics_channel.tracingChannel) return;
	require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[instrumentation:nestjs] subscribing to @nestjs channels");
	(0, _bugtrack_server_utils.bindTracingChannelToSpan)(node_diagnostics_channel.tracingChannel(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_APP_CREATION), (data) => {
		const moduleCls = data.arguments?.[0];
		return (0, _bugtrack_core.startInactiveSpan)(require_wrap_route.getAppCreationSpanOptions(data.moduleVersion, moduleCls?.name));
	});
	const routerMeta = /* @__PURE__ */ new WeakMap();
	node_diagnostics_channel.tracingChannel(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_ROUTER_CONTEXT).subscribe({
		start(data) {
			const instance = data.arguments?.[0];
			const callback = data.arguments?.[1];
			routerMeta.set(data, {
				instanceName: instance?.constructor?.name || "UnnamedInstance",
				callbackName: typeof callback === "function" ? callback.name : "",
				moduleVersion: data.moduleVersion
			});
			if (typeof callback === "function") data.arguments[1] = require_wrap_route.wrapRouteHandler(callback, data.moduleVersion);
		},
		end(data) {
			const handler = data.result;
			const meta = routerMeta.get(data);
			if (typeof handler === "function" && meta && !require_helpers$1.isWrapped(handler)) data.result = require_wrap_route.wrapRequestContextHandler(handler, meta.instanceName, meta.callbackName, meta.moduleVersion);
			routerMeta.delete(data);
		},
		asyncStart: NOOP,
		asyncEnd: NOOP,
		error(data) {
			routerMeta.delete(data);
		}
	});
	subscribeDefaultFilterChannel(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_HTTP_UNKNOWN_ERROR, "auto.http.nestjs.default_filter", isAnsweredBelow500);
	subscribeDefaultFilterChannel(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_RPC_EXCEPTION, "auto.rpc.nestjs.default_filter");
	const seenInterceptorContexts = /* @__PURE__ */ new WeakSet();
	subscribeDecoratorChannel(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_INJECTABLE, (target) => require_wrap_components.patchInjectableTarget(target, seenInterceptorContexts));
	subscribeDecoratorChannel(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_CATCH, require_wrap_components.patchCatchTarget);
	subscribeFactoryDecorator(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_SCHEDULE_CRON, (decorator, data) => {
		const cronDecorator = makeMethodDecorator(decorator, (handler) => require_wrap_handlers.wrapCronHandler(handler));
		return function(...args) {
			const descriptor = args[2];
			const handler = descriptor?.value;
			const result = cronDecorator.apply(this, args);
			const method = descriptor?.value;
			require_helpers$1.setNestScheduleVersion(method, data.moduleVersion);
			if (typeof method === "function" && typeof handler === "function" && method !== handler) require_cron_monitoring.registerCronMonitor(method, handler, [...data.arguments || []], args[0], args[1], data.moduleVersion);
			return result;
		};
	});
	node_diagnostics_channel.tracingChannel(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_SCHEDULE_EXPLORER_WRAP).subscribe({
		start: NOOP,
		end(data) {
			try {
				if (typeof data.result === "function" && require_wrap_handlers.sendsCronCheckIns(data.arguments?.[0])) (0, _bugtrack_core.addNonEnumerableProperty)(data.result, Symbol.for("bugtrack.cron.monitored"), true);
			} catch (e) {
				require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error("[Nest] Failed to check whether a @Cron() job sends check-ins:", e);
			}
		},
		asyncStart: NOOP,
		asyncEnd: NOOP,
		error: NOOP
	});
	subscribeFactoryDecorator(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_SCHEDULE_INTERVAL, (decorator) => makeMethodDecorator(decorator, (handler) => require_wrap_handlers.wrapScheduleHandler(handler, require_wrap_handlers.MECHANISM_INTERVAL)));
	subscribeFactoryDecorator(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_SCHEDULE_TIMEOUT, (decorator) => makeMethodDecorator(decorator, (handler) => require_wrap_handlers.wrapScheduleHandler(handler, require_wrap_handlers.MECHANISM_TIMEOUT)));
	subscribeFactoryDecorator(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_ONEVENT, (decorator, data) => makeMethodDecorator(decorator, (handler) => require_wrap_handlers.wrapEventHandler(handler, data.arguments?.[0])));
	subscribeFactoryDecorator(_bugtrack_server_utils_orchestrion_config.nestjsChannels.NESTJS_PROCESSOR, (decorator, data) => makeProcessorDecorator(decorator, require_wrap_handlers.extractQueueName(data.arguments?.[0])));
}
exports.subscribeToNestChannels = subscribeToNestChannels;

//# sourceMappingURL=orchestrion-subscriber.js.map