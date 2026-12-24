import * as diagnosticsChannel from "node:diagnostics_channel";
import { addNonEnumerableProperty, captureException, debug, isObjectLike, startInactiveSpan } from "@bugtrack/core";
import { bindTracingChannelToSpan } from "@bugtrack/server-utils";
import { nestjsChannels } from "@bugtrack/server-utils/orchestrion/config";
import { DEBUG_BUILD } from "../debug-build.js";
import { filterReportsExceptions, isExpectedError } from "../helpers.js";
import { registerCronMonitor } from "./cron-monitoring.js";
import { isWrapped, markWrapped, setNestScheduleVersion } from "./helpers.js";
import { patchCatchTarget, patchInjectableTarget } from "./wrap-components.js";
import { MECHANISM_INTERVAL, MECHANISM_TIMEOUT, extractQueueName, patchMethodDescriptor, patchProcessorTarget, sendsCronCheckIns, wrapCronHandler, wrapEventHandler, wrapScheduleHandler } from "./wrap-handlers.js";
import { getAppCreationSpanOptions, wrapRequestContextHandler, wrapRouteHandler } from "./wrap-route.js";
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
	diagnosticsChannel.tracingChannel(channelName).subscribe({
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
		patchMethodDescriptor(args[0], args[1], args[2], wrapHandler);
		return original.apply(this, args);
	};
}
/**
* Wrap the class decorator `@Processor` returns so it patches
* `target.prototype.process` before delegating.
*/
function makeProcessorDecorator(original, queueName) {
	return function(...args) {
		patchProcessorTarget(args[0], queueName);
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
	diagnosticsChannel.tracingChannel(channelName).subscribe({
		start: NOOP,
		end(data) {
			const decorator = data.result;
			if (typeof decorator === "function" && !isWrapped(decorator)) {
				const wrapped = wrap(decorator, data);
				markWrapped(wrapped);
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
	return isObjectLike(filter) && typeof filter.isHttpError === "function" && !!filter.isHttpError(exception) && isObjectLike(exception) && Number(exception.statusCode) < 500;
}
/**
* Subscribe to a channel on one of Nest's default exception filters and report the exception it receives as
* `arguments[0]`. Nest still logs the exception and writes the response.
*/
function subscribeDefaultFilterChannel(channelName, mechanismType, shouldIgnore = () => false) {
	diagnosticsChannel.tracingChannel(channelName).subscribe({
		start(data) {
			try {
				const exception = data.arguments[0];
				if (isExpectedError(exception) || filterReportsExceptions(data.self) || shouldIgnore(data.self, exception)) return;
				captureException(exception, { mechanism: {
					handled: false,
					type: mechanismType
				} });
			} catch (e) {
				DEBUG_BUILD && debug.error("[Nest] Failed to capture an unhandled exception:", e);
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
	if (!diagnosticsChannel.tracingChannel) return;
	DEBUG_BUILD && debug.log("[instrumentation:nestjs] subscribing to @nestjs channels");
	bindTracingChannelToSpan(diagnosticsChannel.tracingChannel(nestjsChannels.NESTJS_APP_CREATION), (data) => {
		const moduleCls = data.arguments?.[0];
		return startInactiveSpan(getAppCreationSpanOptions(data.moduleVersion, moduleCls?.name));
	});
	const routerMeta = /* @__PURE__ */ new WeakMap();
	diagnosticsChannel.tracingChannel(nestjsChannels.NESTJS_ROUTER_CONTEXT).subscribe({
		start(data) {
			const instance = data.arguments?.[0];
			const callback = data.arguments?.[1];
			routerMeta.set(data, {
				instanceName: instance?.constructor?.name || "UnnamedInstance",
				callbackName: typeof callback === "function" ? callback.name : "",
				moduleVersion: data.moduleVersion
			});
			if (typeof callback === "function") data.arguments[1] = wrapRouteHandler(callback, data.moduleVersion);
		},
		end(data) {
			const handler = data.result;
			const meta = routerMeta.get(data);
			if (typeof handler === "function" && meta && !isWrapped(handler)) data.result = wrapRequestContextHandler(handler, meta.instanceName, meta.callbackName, meta.moduleVersion);
			routerMeta.delete(data);
		},
		asyncStart: NOOP,
		asyncEnd: NOOP,
		error(data) {
			routerMeta.delete(data);
		}
	});
	subscribeDefaultFilterChannel(nestjsChannels.NESTJS_HTTP_UNKNOWN_ERROR, "auto.http.nestjs.default_filter", isAnsweredBelow500);
	subscribeDefaultFilterChannel(nestjsChannels.NESTJS_RPC_EXCEPTION, "auto.rpc.nestjs.default_filter");
	const seenInterceptorContexts = /* @__PURE__ */ new WeakSet();
	subscribeDecoratorChannel(nestjsChannels.NESTJS_INJECTABLE, (target) => patchInjectableTarget(target, seenInterceptorContexts));
	subscribeDecoratorChannel(nestjsChannels.NESTJS_CATCH, patchCatchTarget);
	subscribeFactoryDecorator(nestjsChannels.NESTJS_SCHEDULE_CRON, (decorator, data) => {
		const cronDecorator = makeMethodDecorator(decorator, (handler) => wrapCronHandler(handler));
		return function(...args) {
			const descriptor = args[2];
			const handler = descriptor?.value;
			const result = cronDecorator.apply(this, args);
			const method = descriptor?.value;
			setNestScheduleVersion(method, data.moduleVersion);
			if (typeof method === "function" && typeof handler === "function" && method !== handler) registerCronMonitor(method, handler, [...data.arguments || []], args[0], args[1], data.moduleVersion);
			return result;
		};
	});
	diagnosticsChannel.tracingChannel(nestjsChannels.NESTJS_SCHEDULE_EXPLORER_WRAP).subscribe({
		start: NOOP,
		end(data) {
			try {
				if (typeof data.result === "function" && sendsCronCheckIns(data.arguments?.[0])) addNonEnumerableProperty(data.result, Symbol.for("bugtrack.cron.monitored"), true);
			} catch (e) {
				DEBUG_BUILD && debug.error("[Nest] Failed to check whether a @Cron() job sends check-ins:", e);
			}
		},
		asyncStart: NOOP,
		asyncEnd: NOOP,
		error: NOOP
	});
	subscribeFactoryDecorator(nestjsChannels.NESTJS_SCHEDULE_INTERVAL, (decorator) => makeMethodDecorator(decorator, (handler) => wrapScheduleHandler(handler, MECHANISM_INTERVAL)));
	subscribeFactoryDecorator(nestjsChannels.NESTJS_SCHEDULE_TIMEOUT, (decorator) => makeMethodDecorator(decorator, (handler) => wrapScheduleHandler(handler, MECHANISM_TIMEOUT)));
	subscribeFactoryDecorator(nestjsChannels.NESTJS_ONEVENT, (decorator, data) => makeMethodDecorator(decorator, (handler) => wrapEventHandler(handler, data.arguments?.[0])));
	subscribeFactoryDecorator(nestjsChannels.NESTJS_PROCESSOR, (decorator, data) => makeProcessorDecorator(decorator, extractQueueName(data.arguments?.[0])));
}
export { subscribeToNestChannels };

//# sourceMappingURL=orchestrion-subscriber.js.map