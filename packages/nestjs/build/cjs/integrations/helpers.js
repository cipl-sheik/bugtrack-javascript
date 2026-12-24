let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
// src/integrations/helpers.ts
/**
* Marks a function as already wrapped so repeated subscriptions/decoration
* don't double-wrap it.
*/
const BUGTRACK_WRAPPED = Symbol.for("bugtrack.nestjs.wrapped");
/** Whether `fn` has already been wrapped by this integration. */
function isWrapped(fn) {
	return !!fn[BUGTRACK_WRAPPED];
}
/** Mark `fn` as wrapped (see {@link isWrapped}). */
function markWrapped(fn) {
	fn[BUGTRACK_WRAPPED] = true;
}
const SCHEDULE_CRON_OPTIONS = "SCHEDULE_CRON_OPTIONS";
const BUGTRACK_CRON_METADATA = "bugtrack:nestjs:bugtrack_cron";
/** The options `@Cron()` stored as metadata on `fn`, if any. */
function getCronOptions(fn) {
	const R = Reflect;
	const options = typeof R.getMetadata === "function" ? R.getMetadata(SCHEDULE_CRON_OPTIONS, fn) : void 0;
	return (0, _bugtrack_core.isObjectLike)(options) ? options : void 0;
}
/**
* Marks a method that `@BugTrackCron()` monitors, and the options of its `@Cron()` if it already has one, so
* `@Cron()` monitoring skips it. Decorators between it and a `@Cron()` above copy the metadata outward.
*/
function markBugTrackCronMethod(fn) {
	const R = Reflect;
	if (typeof R.defineMetadata !== "function") return;
	R.defineMetadata(BUGTRACK_CRON_METADATA, true, fn);
	const cronOptions = getCronOptions(fn);
	if (cronOptions) R.defineMetadata(BUGTRACK_CRON_METADATA, true, cronOptions);
}
/** Whether `fn` or its `@Cron()` options are marked by {@link markBugTrackCronMethod}. */
function isBugTrackCronMethod(fn) {
	const R = Reflect;
	if (typeof R.getMetadata !== "function") return false;
	const cronOptions = getCronOptions(fn);
	return R.getMetadata(BUGTRACK_CRON_METADATA, fn) === true || !!cronOptions && R.getMetadata(BUGTRACK_CRON_METADATA, cronOptions) === true;
}
const NEST_SCHEDULE_VERSIONS = /* @__PURE__ */ new WeakMap();
/** Remembers the `@nestjs/schedule` version whose `@Cron()` stored the options on `method`. */
function setNestScheduleVersion(method, version) {
	if (typeof method !== "function" || !version) return;
	const cronOptions = getCronOptions(method);
	if (cronOptions) NEST_SCHEDULE_VERSIONS.set(cronOptions, version);
}
/** The `@nestjs/schedule` version that stored these `@Cron()` options, if the SDK saw the decorator run. */
function getNestScheduleVersion(cronOptions) {
	return NEST_SCHEDULE_VERSIONS.get(cronOptions);
}
/**
* Copy NestJS reflect-metadata from one object onto another so decorators
* (param decorators, guards, `@EventPattern`, ...) that read it keep working
* No-op when `reflect-metadata` isn't loaded.
*/
function copyReflectMetadata(from, to) {
	const R = Reflect;
	if (typeof R.getMetadataKeys !== "function" || typeof R.getMetadata !== "function" || typeof R.defineMetadata !== "function") return;
	for (const key of R.getMetadataKeys(from)) R.defineMetadata(key, R.getMetadata(key, from), to);
}
const UNCOPIED_FUNCTION_KEYS = /* @__PURE__ */ new Set([
	"length",
	"name",
	"prototype",
	"arguments",
	"caller",
	BUGTRACK_WRAPPED
]);
/**
* Carry over what decorators left on `from` to the function that replaces it: reflect-metadata and own
* properties, including symbol keys.
*/
function copyDecoratorState(from, to) {
	copyReflectMetadata(from, to);
	for (const key of Reflect.ownKeys(from)) {
		const propDescriptor = Object.getOwnPropertyDescriptor(from, key);
		if (propDescriptor && !UNCOPIED_FUNCTION_KEYS.has(key)) Object.defineProperty(to, key, propDescriptor);
	}
}
/**
* Mark a target class as patched (for the given pass) so it's instrumented
* only once, and to stay idempotent across repeated subscriptions/decoration.
*
* NOTE: Due to inheritance, we cannot read target directly otherwise we can receive the value from the parent.
*/
function isTargetPatched(target, flag) {
	if (Object.prototype.hasOwnProperty.call(target, flag)) return true;
	(0, _bugtrack_core.addNonEnumerableProperty)(target, flag, true);
	return false;
}
/** Origin for the app-creation / request-context / request-handler HTTP spans. */
const HTTP_ORIGIN = "auto.http.nestjs";
/** Origin for middleware/guard/pipe/interceptor/exception_filter spans. */
function middlewareOrigin(componentType) {
	const base = "auto.middleware.nestjs";
	return componentType ? `${base}.${componentType}` : base;
}
/**
* Returns span options for nest middleware spans.
* name = provided name or class name.
*/
function getMiddlewareSpanOptions(target, name = void 0, componentType = void 0) {
	return {
		name: name ?? target.name ?? "unknown",
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.MIDDLEWARE,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: middlewareOrigin(componentType)
		}
	};
}
/**
* Returns span options for nest event spans.
*/
function getEventSpanOptions(event) {
	const client = (0, _bugtrack_core.getClient)();
	const isStreamed = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
	const description = `event ${event}`;
	return {
		name: isStreamed ? event : description,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
			[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: event,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.event.nestjs",
			...isStreamed && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
		},
		forceTransaction: true
	};
}
const PROCESS_OPERATION = "process";
/**
* Returns span options for nest bullmq process spans. `queueName` is undefined when the `@Processor`
* decorator has no queue name.
*/
function getBullMQProcessSpanOptions(queueName) {
	const client = (0, _bugtrack_core.getClient)();
	const isStreamed = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
	return {
		name: queueName ? isStreamed ? `${PROCESS_OPERATION} ${queueName}` : `${queueName} ${PROCESS_OPERATION}` : PROCESS_OPERATION,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.QUEUE_PROCESS,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.queue.nestjs.bullmq",
			[_bugtrack_conventions_attributes.MESSAGING_SYSTEM]: "bullmq",
			[_bugtrack_conventions_attributes.MESSAGING_OPERATION_TYPE]: PROCESS_OPERATION,
			[_bugtrack_conventions_attributes.MESSAGING_DESTINATION_NAME]: queueName
		}
	};
}
/**
* Proxies the next() call in a nestjs middleware to end the span when called
*/
function getNextProxy(next, span, prevSpan) {
	return new Proxy(next, { apply: (originalNext, thisArgNext, argsNext) => {
		span.end();
		if (prevSpan) return (0, _bugtrack_core.withActiveSpan)(prevSpan, () => {
			return Reflect.apply(originalNext, thisArgNext, argsNext);
		});
		else return Reflect.apply(originalNext, thisArgNext, argsNext);
	} });
}
exports.HTTP_ORIGIN = HTTP_ORIGIN;
exports.copyDecoratorState = copyDecoratorState;
exports.getBullMQProcessSpanOptions = getBullMQProcessSpanOptions;
exports.getCronOptions = getCronOptions;
exports.getEventSpanOptions = getEventSpanOptions;
exports.getMiddlewareSpanOptions = getMiddlewareSpanOptions;
exports.getNestScheduleVersion = getNestScheduleVersion;
exports.getNextProxy = getNextProxy;
exports.isBugTrackCronMethod = isBugTrackCronMethod;
exports.isTargetPatched = isTargetPatched;
exports.isWrapped = isWrapped;
exports.markBugTrackCronMethod = markBugTrackCronMethod;
exports.markWrapped = markWrapped;
exports.setNestScheduleVersion = setNestScheduleVersion;

//# sourceMappingURL=helpers.js.map