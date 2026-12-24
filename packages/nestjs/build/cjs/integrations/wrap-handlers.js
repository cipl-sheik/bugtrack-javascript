let _bugtrack_core = require("@bugtrack/core");
const require_cron_monitoring = require("./cron-monitoring.js");
const require_helpers = require("./helpers.js");
// src/integrations/wrap-handlers.ts
/**
* Span-emitting / error-capturing logic for the `@Cron`/`@Interval`/
* `@Timeout` (schedule), `@OnEvent` (event), and `@Processor` (bullmq)
* handlers.
*
* @module
*/
const MECHANISM_CRON = "auto.function.nestjs.cron";
const MECHANISM_INTERVAL = "auto.function.nestjs.interval";
const MECHANISM_TIMEOUT = "auto.function.nestjs.timeout";
const MECHANISM_EVENT = "auto.event.nestjs";
const MECHANISM_BULLMQ = "auto.queue.nestjs.bullmq";
const EVENT_LISTENER_METADATA = "EVENT_LISTENER_METADATA";
function captureHandlerError(error, mechanismType) {
	(0, _bugtrack_core.captureException)(error, { mechanism: {
		handled: false,
		type: mechanismType
	} });
}
/**
* Wrap a scheduled handler (`@Cron`/`@Interval`/`@Timeout`): fork the
* isolation scope and capture errors. NOT async. Preserve the handler's sync
* return type, so sync and async errors are handled on separate paths.
*/
function wrapScheduleHandler(handler, mechanismType) {
	return function(...args) {
		return (0, _bugtrack_core.withIsolationScope)(() => {
			let result;
			try {
				result = handler.apply(this, args);
			} catch (error) {
				captureHandlerError(error, mechanismType);
				throw error;
			}
			if ((0, _bugtrack_core.isThenable)(result)) return result.then(void 0, (error) => {
				captureHandlerError(error, mechanismType);
				throw error;
			});
			return result;
		});
	};
}
/** Whether a `@Cron()` method sends check-ins when it runs, from `monitorCronJobs` or `@BugTrackCron()`. */
function sendsCronCheckIns(method) {
	return typeof method === "function" && (require_helpers.isBugTrackCronMethod(method) || !!require_cron_monitoring.resolveCronMonitor(method));
}
/**
* Wrap a `@Cron` handler like {@link wrapScheduleHandler}, sending check-ins when `monitorCronJobs` is enabled.
*/
function wrapCronHandler(handler) {
	const scheduleHandler = wrapScheduleHandler(handler, MECHANISM_CRON);
	const wrapped = function(...args) {
		const monitor = require_cron_monitoring.resolveCronMonitor(wrapped);
		if (!monitor) return scheduleHandler.apply(this, args);
		return (0, _bugtrack_core.startNewTrace)(() => (0, _bugtrack_core.withMonitor)(monitor.slug, () => scheduleHandler.apply(this, args), monitor.config));
	};
	return wrapped;
}
function eventNameFromEvent(event) {
	if (typeof event === "string") return event;
	if (Array.isArray(event)) return event.map(eventNameFromEvent).join(",");
	return String(event);
}
/**
* Derive the event name(s) for an @OnEvent span. The wrapped handler carries
* `EVENT_LISTENER_METADATA` (set by the original decorator), which lists every
* event when multiple @OnEvent decorators are stacked; fall back to the event
* captured from the decorator factory.
*/
function deriveEventName(handler, fallbackEvent) {
	const R = Reflect;
	if (typeof R.getMetadataKeys === "function" && typeof R.getMetadata === "function") {
		if (R.getMetadataKeys(handler)?.includes(EVENT_LISTENER_METADATA)) {
			const eventData = R.getMetadata(EVENT_LISTENER_METADATA, handler);
			if (Array.isArray(eventData)) return eventData.map((entry) => {
				const event = (0, _bugtrack_core.isObjectLike)(entry) ? entry.event : void 0;
				return event ? eventNameFromEvent(event) : "";
			}).reverse().join("|");
		}
	}
	return eventNameFromEvent(fallbackEvent);
}
/**
* Wrap an @OnEvent handler: fork the isolation scope, open an `event.nestjs`
* transaction, and capture errors (event-handler errors bypass the global filter).
*/
function wrapEventHandler(handler, fallbackEvent) {
	const wrapped = async function(...args) {
		const eventName = deriveEventName(wrapped, fallbackEvent);
		return (0, _bugtrack_core.withIsolationScope)(() => (0, _bugtrack_core.startSpan)(require_helpers.getEventSpanOptions(eventName), async () => {
			try {
				return await handler.apply(this, args);
			} catch (error) {
				captureHandlerError(error, MECHANISM_EVENT);
				throw error;
			}
		}));
	};
	return wrapped;
}
/**
* Wrap a BullMQ `process` method: fork the isolation scope, open a
* `queue.process` transaction, and capture errors.
*/
function wrapBullMQProcess(process, queueName) {
	return function(...args) {
		return (0, _bugtrack_core.withIsolationScope)(() => (0, _bugtrack_core.startSpan)(require_helpers.getBullMQProcessSpanOptions(queueName), async () => {
			try {
				return await process.apply(this, args);
			} catch (error) {
				captureHandlerError(error, MECHANISM_BULLMQ);
				throw error;
			}
		}));
	};
}
/**
* Replace a method decorator's `descriptor.value` with a wrapped handler (via
* `wrapHandler`), preserving the handler name, Reflect metadata, and own
* properties (including symbol keys) while marking it wrapped. Used by the
* orchestrion factory subscriber.
*/
function patchMethodDescriptor(target, propertyKey, descriptor, wrapHandler) {
	const handler = descriptor?.value;
	if (descriptor && handler && typeof handler === "function" && !target?.__BUGTRACK_INTERNAL__ && !require_helpers.isWrapped(handler)) {
		const wrapped = wrapHandler(handler, target, propertyKey);
		require_helpers.copyDecoratorState(handler, wrapped);
		Object.defineProperty(wrapped, "name", {
			value: handler.name || String(propertyKey),
			configurable: true
		});
		require_helpers.markWrapped(wrapped);
		descriptor.value = wrapped;
	}
}
/**
* Extract the queue name from `@Processor('name')` or `@Processor({ name })`.
*/
function extractQueueName(arg) {
	if (typeof arg === "string") return arg;
	if (arg && typeof arg === "object" && "name" in arg && typeof arg.name === "string") return arg.name;
}
/**
* Patch a `@Processor`-decorated class's `prototype.process` with a wrapped
* version, preserving its name, Reflect metadata, and own properties.
*/
function patchProcessorTarget(target, queueName) {
	const prototype = target?.prototype;
	const process = prototype?.process;
	if (prototype && process && typeof process === "function" && !target?.__BUGTRACK_INTERNAL__ && !require_helpers.isWrapped(process)) {
		const wrapped = wrapBullMQProcess(process, queueName);
		require_helpers.copyDecoratorState(process, wrapped);
		Object.defineProperty(wrapped, "name", {
			value: process.name || "process",
			configurable: true
		});
		require_helpers.markWrapped(wrapped);
		prototype.process = wrapped;
	}
}
exports.MECHANISM_BULLMQ = MECHANISM_BULLMQ;
exports.MECHANISM_CRON = MECHANISM_CRON;
exports.MECHANISM_EVENT = MECHANISM_EVENT;
exports.MECHANISM_INTERVAL = MECHANISM_INTERVAL;
exports.MECHANISM_TIMEOUT = MECHANISM_TIMEOUT;
exports.extractQueueName = extractQueueName;
exports.patchMethodDescriptor = patchMethodDescriptor;
exports.patchProcessorTarget = patchProcessorTarget;
exports.sendsCronCheckIns = sendsCronCheckIns;
exports.wrapBullMQProcess = wrapBullMQProcess;
exports.wrapCronHandler = wrapCronHandler;
exports.wrapEventHandler = wrapEventHandler;
exports.wrapScheduleHandler = wrapScheduleHandler;

//# sourceMappingURL=wrap-handlers.js.map