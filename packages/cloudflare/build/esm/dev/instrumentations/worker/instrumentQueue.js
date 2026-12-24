import { TraceFlags } from "@opentelemetry/api";
import { BUGTRACK_LINK_TYPE, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, FAAS_TRIGGER, MESSAGING_BATCH_MESSAGE_COUNT, MESSAGING_DESTINATION_NAME, MESSAGING_MESSAGE_RETRY_COUNT, MESSAGING_OPERATION_NAME, MESSAGING_OPERATION_TYPE, MESSAGING_SYSTEM } from "@bugtrack/conventions/attributes";
import { QUEUE_PROCESS } from "@bugtrack/conventions/op";
import { captureException, startSpan, withIsolationScope } from "@bugtrack/core";
import { flushAndDispose } from "../../flush.js";
import { ensureInstrumented } from "../../instrument.js";
import { getFinalOptions } from "../../options.js";
import { addCloudResourceContext } from "../../scope-utils.js";
import { init } from "../../sdk.js";
import { continueCloudflareTrace } from "../../utils/cloudflareTrace.js";
import { instrumentContext } from "../../utils/instrumentContext.js";
import { setInvocationState } from "../../utils/invocationContext.js";
import { extractQueueTraceContext } from "../../utils/queueTraceMeta.js";
import { instrumentEnv } from "./instrumentEnv.js";
// src/instrumentations/worker/instrumentQueue.ts
function extractQueueTraceLinks(batch) {
	const linkedSpans = /* @__PURE__ */ new Set();
	const links = [];
	for (const message of batch.messages) {
		const producerContext = extractQueueTraceContext(message.body);
		if (!producerContext) continue;
		const spanKey = `${producerContext.traceId}-${producerContext.spanId}`;
		if (linkedSpans.has(spanKey)) continue;
		linkedSpans.add(spanKey);
		links.push({
			context: {
				traceId: producerContext.traceId,
				spanId: producerContext.spanId,
				traceFlags: producerContext.sampled ? TraceFlags.SAMPLED : TraceFlags.NONE
			},
			attributes: { [BUGTRACK_LINK_TYPE]: "message_origin" }
		});
	}
	return links;
}
/**
* Core queue handler logic - wraps execution with BugTrack instrumentation.
*/
function wrapQueueHandler(batch, options, context, fn) {
	return withIsolationScope((isolationScope) => {
		const waitUntil = context.waitUntil.bind(context);
		setInvocationState(isolationScope, { ctx: context });
		const client = init({
			...options,
			ctx: context
		});
		isolationScope.setClient(client);
		addCloudResourceContext(isolationScope);
		continueCloudflareTrace(context);
		return startSpan({
			name: `process ${batch.queue}`,
			links: extractQueueTraceLinks(batch),
			attributes: {
				[BUGTRACK_OP]: QUEUE_PROCESS,
				[FAAS_TRIGGER]: "pubsub",
				[MESSAGING_DESTINATION_NAME]: batch.queue,
				[MESSAGING_SYSTEM]: "cloudflare",
				[MESSAGING_OPERATION_TYPE]: "process",
				[MESSAGING_OPERATION_NAME]: "process",
				[MESSAGING_BATCH_MESSAGE_COUNT]: batch.messages.length,
				[MESSAGING_MESSAGE_RETRY_COUNT]: batch.messages.reduce((acc, message) => acc + message.attempts - 1, 0),
				[BUGTRACK_ORIGIN]: "auto.faas.cloudflare.queue",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "task"
			}
		}, async () => {
			try {
				return await fn();
			} catch (e) {
				captureException(e, { mechanism: {
					handled: false,
					type: "auto.faas.cloudflare.queue"
				} });
				throw e;
			} finally {
				waitUntil(flushAndDispose(client));
			}
		});
	});
}
/**
* Instruments a queue handler for ExportedHandler (env/ctx come from args).
*/
function instrumentExportedHandlerQueue(handler, optionsCallback) {
	if (!("queue" in handler) || typeof handler.queue !== "function") return;
	handler.queue = ensureInstrumented(handler.queue, (original) => new Proxy(original, { apply(target, thisArg, args) {
		const [batch, env, ctx] = args;
		const context = instrumentContext(ctx);
		const options = getFinalOptions(optionsCallback(env), env);
		args[1] = instrumentEnv(env, options);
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
export { instrumentExportedHandlerQueue, instrumentWorkerEntrypointQueue };

//# sourceMappingURL=instrumentQueue.js.map