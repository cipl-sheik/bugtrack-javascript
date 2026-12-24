import { MESSAGING_DESTINATION_NAME, MESSAGING_MESSAGE_ID, MESSAGING_OPERATION_NAME, MESSAGING_SYSTEM, URL_FULL } from "@bugtrack/conventions/attributes";
import { getIsolationScope, spanToJSON } from "@bugtrack/core";
// src/server/vercelQueuesMonitoring.ts
const ATTR_MESSAGING_CONSUMER_GROUP_NAME = "messaging.consumer.group.name";
const ATTR_MESSAGING_MESSAGE_DELIVERY_COUNT = "messaging.message.delivery_count";
const ATTR_BUGTRACK_QUEUE_ENRICHED = "bugtrack.queue.enriched";
/**
* Checks if the incoming request is a Vercel Queue consumer callback (push mode)
* and enriches the http.server span with OTel messaging semantic attributes.
*
* Vercel Queues push delivery sends a CloudEvent POST with the header:
*   ce-type: com.vercel.queue.v2beta
* along with ce-vqs* headers carrying queue metadata.
*/
function maybeEnrichQueueConsumerSpan(span) {
	const headers = getIsolationScope().getScopeData().sdkProcessingMetadata?.normalizedRequest?.headers;
	if (!headers) return;
	if ((Array.isArray(headers["ce-type"]) ? headers["ce-type"][0] : headers["ce-type"]) !== "com.vercel.queue.v2beta") return;
	const queueName = getHeader(headers, "ce-vqsqueuename");
	const messageId = getHeader(headers, "ce-vqsmessageid");
	const consumerGroup = getHeader(headers, "ce-vqsconsumergroup");
	const deliveryCount = getHeader(headers, "ce-vqsdeliverycount");
	span.setAttribute(MESSAGING_SYSTEM, "vercel.queue");
	span.setAttribute(MESSAGING_OPERATION_NAME, "process");
	if (queueName) span.setAttribute(MESSAGING_DESTINATION_NAME, queueName);
	if (messageId) span.setAttribute(MESSAGING_MESSAGE_ID, messageId);
	if (consumerGroup) span.setAttribute(ATTR_MESSAGING_CONSUMER_GROUP_NAME, consumerGroup);
	if (deliveryCount) {
		const count = parseInt(deliveryCount, 10);
		if (!isNaN(count)) span.setAttribute(ATTR_MESSAGING_MESSAGE_DELIVERY_COUNT, count);
	}
	span.setAttribute(ATTR_BUGTRACK_QUEUE_ENRICHED, true);
}
/**
* Checks if an outgoing http.client span targets the Vercel Queues API
* and enriches it with OTel messaging semantic attributes (producer side).
*
* The Vercel Queues API lives at *.vercel-queue.com/api/v3/topic/<topic>.
* We use domain-based detection to avoid false positives from user routes.
*/
function maybeEnrichQueueProducerSpan(span) {
	const urlFull = spanToJSON(span).attributes?.[URL_FULL];
	if (!urlFull) return;
	let parsed;
	try {
		parsed = new URL(urlFull);
	} catch {
		return;
	}
	if (parsed.hostname !== "vercel-queue.com" && !parsed.hostname.endsWith(".vercel-queue.com")) return;
	const encodedTopic = parsed.pathname.match(/^\/api\/v3\/topic\/([^/]+)/)?.[1];
	if (!encodedTopic) return;
	const topic = decodeURIComponent(encodedTopic);
	span.setAttribute(MESSAGING_SYSTEM, "vercel.queue");
	span.setAttribute(MESSAGING_DESTINATION_NAME, topic);
	span.setAttribute(MESSAGING_OPERATION_NAME, "send");
	span.setAttribute(ATTR_BUGTRACK_QUEUE_ENRICHED, true);
}
/**
* Cleans up the internal marker attribute from enriched queue spans on end.
*/
function maybeCleanupQueueSpan(span) {
	if (spanToJSON(span).attributes?.[ATTR_BUGTRACK_QUEUE_ENRICHED]) span.setAttribute(ATTR_BUGTRACK_QUEUE_ENRICHED, void 0);
}
function getHeader(headers, name) {
	const value = headers[name];
	return Array.isArray(value) ? value[0] : value;
}
export { maybeCleanupQueueSpan, maybeEnrichQueueConsumerSpan, maybeEnrichQueueProducerSpan };

//# sourceMappingURL=vercelQueuesMonitoring.js.map