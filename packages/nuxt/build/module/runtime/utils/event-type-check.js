// src/runtime/utils/event-type-check.ts
function hasCloudflareProperty(context) {
	return context !== null && typeof context === "object" && "cloudflare" in context && typeof context.cloudflare === "object" && context.cloudflare !== null && "context" in context.cloudflare;
}
/**
* Type guard to check if an event context object has cf properties
*/
function hasCfProperty(context) {
	return context !== null && typeof context === "object" && "cf" in context && typeof context.cf === "object" && context.cf !== null;
}
function hasCfAndCloudflare(context) {
	return hasCfProperty(context) && hasCloudflareProperty(context);
}
/**
* Type guard to check if an event is a Cloudflare event (nested in _platform or direct)
*/
function isEventType(event) {
	if (event === null || typeof event !== "object") return false;
	return "protocol" in event && "host" in event && typeof event.protocol === "string" && typeof event.host === "string" && "context" in event && typeof event.context === "object" && event.context !== null && (hasCfAndCloudflare(event.context) || "_platform" in event.context && hasCfAndCloudflare(event.context._platform));
}
/**
* Extracts cf properties from a Cloudflare event
*/
function getCfProperties(event) {
	if ("cf" in event.context) return event.context.cf;
	return event.context._platform.cf;
}
/**
* Extracts cloudflare properties from a Cloudflare event
*/
function getCloudflareProperties(event) {
	if ("cloudflare" in event.context) return event.context.cloudflare;
	return event.context._platform.cloudflare;
}
export { getCfProperties, getCloudflareProperties, hasCfProperty, isEventType };
