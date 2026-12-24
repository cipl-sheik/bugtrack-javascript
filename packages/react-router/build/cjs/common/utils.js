let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("./debug-build.js");
// src/common/utils.ts
/**
* Extracts pathname from request URL.
* Falls back to '<unknown>' with DEBUG warning if URL cannot be parsed.
*/
function getPathFromRequest(request) {
	try {
		return new URL(request.url).pathname;
	} catch {
		try {
			return new URL(request.url, "http://example.com").pathname;
		} catch (error) {
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Failed to parse URL from request:", request.url, error);
			return "<unknown>";
		}
	}
}
/**
* Extracts route pattern from instrumentation info.
* Prefers `pattern` (planned for v8) over `unstable_pattern` (v7.x).
*/
function getPattern(info) {
	return info.pattern ?? info.unstable_pattern;
}
/**
* Normalizes route path by ensuring it starts with a slash.
* Returns undefined if the input is falsy.
*/
function normalizeRoutePath(pattern) {
	if (!pattern) return;
	return pattern.startsWith("/") ? pattern : `/${pattern}`;
}
/**
* Captures an error from instrumentation result.
* Caller must verify result contains an Error before calling.
*/
function captureInstrumentationError(result, captureErrors, mechanismType, data) {
	if (captureErrors) (0, _bugtrack_core.captureException)(result.error, { mechanism: {
		type: mechanismType,
		handled: false,
		data
	} });
}
exports.captureInstrumentationError = captureInstrumentationError;
exports.getPathFromRequest = getPathFromRequest;
exports.getPattern = getPattern;
exports.normalizeRoutePath = normalizeRoutePath;

//# sourceMappingURL=utils.js.map