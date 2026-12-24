let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_queueTraceMeta = require("../../utils/queueTraceMeta.js");
// src/instrumentations/worker/instrumentQueueProducer.ts
const ORIGIN = "auto.faas.cloudflare.queue";
function startPublishSpan(options, callback) {
	const { bindingName, bodySize, messageCount } = options;
	return (0, _bugtrack_core.startSpan)({
		name: `send ${bindingName}`,
		attributes: {
			[_bugtrack_conventions_attributes.MESSAGING_SYSTEM]: "cloudflare",
			[_bugtrack_conventions_attributes.MESSAGING_DESTINATION_NAME]: bindingName,
			[_bugtrack_conventions_attributes.MESSAGING_OPERATION_TYPE]: "send",
			[_bugtrack_conventions_attributes.MESSAGING_OPERATION_NAME]: "send",
			[_bugtrack_conventions_attributes.MESSAGING_BATCH_MESSAGE_COUNT]: messageCount,
			[_bugtrack_conventions_attributes.MESSAGING_MESSAGE_BODY_SIZE]: bodySize,
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.QUEUE_PUBLISH,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: ORIGIN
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
					const tracedMessage = require_queueTraceMeta.addQueueTraceContext(message, (0, _bugtrack_core.getTraceData)()["bugtrack-trace"]);
					span.setAttribute(_bugtrack_conventions_attributes.MESSAGING_MESSAGE_BODY_SIZE, getBodySize(tracedMessage));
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
					const bugtrackTrace = (0, _bugtrack_core.getTraceData)()["bugtrack-trace"];
					const tracedMessages = messageArray.map((message) => ({
						...message,
						body: require_queueTraceMeta.addQueueTraceContext(message.body, bugtrackTrace)
					}));
					span.setAttribute(_bugtrack_conventions_attributes.MESSAGING_MESSAGE_BODY_SIZE, getBatchBodySize(tracedMessages));
					return Reflect.apply(original, target, [tracedMessages, options]);
				});
			};
		}
		const value = Reflect.get(target, prop);
		return typeof value === "function" ? value.bind(target) : value;
	} });
}
exports.instrumentQueueProducer = instrumentQueueProducer;

//# sourceMappingURL=instrumentQueueProducer.js.map