import { BUGTRACK_OP, BUGTRACK_ORIGIN, MESSAGING_BATCH_MESSAGE_COUNT, MESSAGING_DESTINATION_NAME, MESSAGING_MESSAGE_BODY_SIZE, MESSAGING_OPERATION_NAME, MESSAGING_OPERATION_TYPE, MESSAGING_SYSTEM } from "@bugtrack/conventions/attributes";
import { QUEUE_PUBLISH } from "@bugtrack/conventions/op";
import { getTraceData, startSpan } from "@bugtrack/core";
import { addQueueTraceContext } from "../../utils/queueTraceMeta.js";
// src/instrumentations/worker/instrumentQueueProducer.ts
const ORIGIN = "auto.faas.cloudflare.queue";
function startPublishSpan(options, callback) {
	const { bindingName, bodySize, messageCount } = options;
	return startSpan({
		name: `send ${bindingName}`,
		attributes: {
			[MESSAGING_SYSTEM]: "cloudflare",
			[MESSAGING_DESTINATION_NAME]: bindingName,
			[MESSAGING_OPERATION_TYPE]: "send",
			[MESSAGING_OPERATION_NAME]: "send",
			[MESSAGING_BATCH_MESSAGE_COUNT]: messageCount,
			[MESSAGING_MESSAGE_BODY_SIZE]: bodySize,
			[BUGTRACK_OP]: QUEUE_PUBLISH,
			[BUGTRACK_ORIGIN]: ORIGIN
		}
	}, callback);
}
function getBodySize(body) {
	if (body == null) return;
	if (typeof body === "string") return new TextEncoder().encode(body).byteLength;
	if (body instanceof ArrayBuffer) return body.byteLength;
	if (ArrayBuffer.isView(body)) return body.byteLength;
	try {
		return new TextEncoder().encode(JSON.stringify(body)).byteLength;
	} catch {
		return;
	}
}
function getBatchBodySize(messages) {
	return messages.reduce((acc, message) => {
		const size = getBodySize(message.body);
		if (size === void 0) return acc;
		return (acc ?? 0) + size;
	}, void 0);
}
/**
* Wraps a Queue producer binding to create `queue.publish` spans on
* `send` and `sendBatch` calls.
*
* The queue's own name is not available on the binding object, so we use
* the env binding key (e.g. `MY_QUEUE`) as `messaging.destination.name`.
*/
function instrumentQueueProducer(queue, bindingName, enableTracePropagation = false) {
	return new Proxy(queue, { get(target, prop, receiver) {
		if (prop === "send") {
			const original = Reflect.get(target, prop, receiver);
			return function(message, options) {
				if (!enableTracePropagation) return startPublishSpan({
					bindingName,
					bodySize: getBodySize(message)
				}, () => Reflect.apply(original, target, [message, options]));
				return startPublishSpan({
					bindingName,
					bodySize: void 0
				}, (span) => {
					const tracedMessage = addQueueTraceContext(message, getTraceData()["bugtrack-trace"]);
					span.setAttribute(MESSAGING_MESSAGE_BODY_SIZE, getBodySize(tracedMessage));
					return Reflect.apply(original, target, [tracedMessage, options]);
				});
			};
		}
		if (prop === "sendBatch") {
			const original = Reflect.get(target, prop, receiver);
			return function(messages, options) {
				const messageArray = Array.from(messages);
				const messageCount = messageArray.length;
				if (!enableTracePropagation) return startPublishSpan({
					bindingName,
					bodySize: getBatchBodySize(messageArray),
					messageCount
				}, () => Reflect.apply(original, target, [messageArray, options]));
				return startPublishSpan({
					bindingName,
					bodySize: void 0,
					messageCount
				}, (span) => {
					const bugtrackTrace = getTraceData()["bugtrack-trace"];
					const tracedMessages = messageArray.map((message) => ({
						...message,
						body: addQueueTraceContext(message.body, bugtrackTrace)
					}));
					span.setAttribute(MESSAGING_MESSAGE_BODY_SIZE, getBatchBodySize(tracedMessages));
					return Reflect.apply(original, target, [tracedMessages, options]);
				});
			};
		}
		const value = Reflect.get(target, prop);
		return typeof value === "function" ? value.bind(target) : value;
	} });
}
export { instrumentQueueProducer };

//# sourceMappingURL=instrumentQueueProducer.js.map