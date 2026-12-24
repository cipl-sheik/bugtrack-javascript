import { WINDOW } from "../helpers.js";
// src/tracing/utils.ts
/**
* Checks if the baggage header has BugTrack values.
*/
function baggageHeaderHasBugTrackValues(baggageHeader) {
	return baggageHeader.split(",").some((value) => value.trim().startsWith("bugtrack-"));
}
/**
* Gets the full URL from a given URL string.
*/
function getFullURL(url) {
	try {
		return new URL(url, WINDOW.location?.href).href;
	} catch {
		return;
	}
}
/**
* Checks if the entry is a PerformanceResourceTiming.
*/
function isPerformanceResourceTiming(entry) {
	return entry.entryType === "resource" && "initiatorType" in entry && typeof entry.nextHopProtocol === "string" && (entry.initiatorType === "fetch" || entry.initiatorType === "xmlhttprequest");
}
/**
* Creates a Headers object from a record of string key-value pairs, and returns undefined if it fails.
*/
function createHeadersSafely(headers) {
	try {
		return new Headers(headers);
	} catch {
		return;
	}
}
export { baggageHeaderHasBugTrackValues, createHeadersSafely, getFullURL, isPerformanceResourceTiming };

//# sourceMappingURL=utils.js.map