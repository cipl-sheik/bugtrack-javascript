let _opentelemetry_api = require("@opentelemetry/api");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_flush = require("../../flush.js");
const require_instrument = require("../../instrument.js");
const require_options = require("../../options.js");
const require_scope_utils = require("../../scope-utils.js");
const require_sdk = require("../../sdk.js");
const require_cloudflareTrace = require("../../utils/cloudflareTrace.js");
const require_instrumentContext = require("../../utils/instrumentContext.js");
const require_invocationContext = require("../../utils/invocationContext.js");
const require_queueTraceMeta = require("../../utils/queueTraceMeta.js");
const require_instrumentEnv = require("./instrumentEnv.js");
// src/instrumentations/worker/instrumentQueue.ts
function extractQueueTraceLinks(batch) {
	const linkedSpans = /* @__PURE__ */ new Set();
	const links = [];
	for (const message of batch.messages) {
		const producerContext = require_queueTraceMeta.extractQueueTraceContext(message.body);
		if (!producerContext) continue;
		const spanKey = `${producerContext.traceId}-${producerContext.spanId}`;
		if (linkedSpans.has(spanKey)) continue;
		linkedSpans.add(spanKey);
		links.push({
			context: {
				traceId: producerContext.traceId,
				spanId: producerContext.spanId,
				traceFlags: producerContext.sampled ? _opentelemetry_api.TraceFlags.SAMPLED : _opentelemetry_api.TraceFlags.NONE
			},
			attributes: { [_bugtrack_conventions_attributes.BUGTRACK_LINK_TYPE]: "message_origin" }
		});
	}
	return links;
}
/**
* Core queue handler logic - wraps execution with BugTrack instrumentation.
*/
function wrapQueueHandler(batch, options, context, fn) {
	return (0, _bugtrack_core.withIsolationScope)((isolationScope) => {
		const waitUntil = context.waitUntil.bind(context);
		require_invocationContext.setInvocationState(isolationScope, { ctx: context });
		const client = require_sdk.init({
			...options,
			ctx: context
		});
		isolationScope.setClient(client);
		require_scope_utils.addCloudResourceContext(isolationScope);
		require_cloudflareTrace.continueCloudflareTrace(context);
		return (0, _bugtrack_core.startSpan)({
			name: `process ${batch.queue}`,
			links: extractQueueTraceLinks(batch),
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.QUEUE_PROCESS,
				[_bugtrack_conventions_attributes.FAAS_TRIGGER]: "pubsub",
				[_bugtrack_conventions_attributes.MESSAGING_DESTINATION_NAME]: batch.queue,
				[_bugtrack_conventions_attributes.MESSAGING_SYSTEM]: "cloudflare",
				[_bugtrack_conventions_attributes.MESSAGING_OPERATION_TYPE]: "process",
				[_bugtrack_conventions_attributes.MESSAGING_OPERATION_NAME]: "process",
				[_bugtrack_conventions_attributes.MESSAGING_BATCH_MESSAGE_COUNT]: batch.messages.length,
				[_bugtrack_conventions_attributes.MESSAGING_MESSAGE_RETRY_COUNT]: batch.messages.reduce((acc, message) => acc + message.attempts - 1, 0),
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.faas.cloudflare.queue",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "task"
			}
		}, async () => {
			try {
				return await fn();
			} catch (e) {
				(0, _bugtrack_core.captureException)(e, { mechanism: {
					handled: false,
					type: "auto.faas.cloudflare.queue"
				} });
				throw e;
			} finally {
				waitUntil(require_flush.flushAndDispose(client));
			}
		});
	});
}
/**
* Instruments a queue handler for ExportedHandler (env/ctx come from args).
*/
function instrumentExportedHandlerQueue(handler, optionsCallback) {
	if (!("queue" in handler) || typeof handler.queue !== "function") return;
	handler.queue = require_instrument.ensureInstrumented(handler.queue, (original) => new Proxy(original, { apply(target, thisArg, args) {
		const [batch, env, ctx] = args;
		const context = require_instrumentContext.instrumentContext(ctx);
		const options = require_options.getFinalOptions(optionsCallback(env), env);
		args[1] = require_instrumentEnv.instrumentEnv(env, options);
		args[2] = context;
		return wrapQueueHandler(batch, options, context, () => target.apply(thisArg, args));
	} }));
}
/**
* Instruments a queue method for WorkerEntrypoint (options/context already available).
*/
function instrumentWorkerEntrypointQueue(instance, options, context) {
	if (!instance.queue) return;
	const original = instance.queue.bind(instance);
	instance.queue = new Proxy(original, { apply(target, thisArg, args) {
		const [batch] = args;
		return wrapQueueHandler(batch, options, context, () => Reflect.apply(target, thisArg, args));
	} });
}
exports.instrumentExportedHandlerQueue = instrumentExportedHandlerQueue;
exports.instrumentWorkerEntrypointQueue = instrumentWorkerEntrypointQueue;

//# sourceMappingURL=instrumentQueue.js.map