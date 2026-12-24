let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
const require_isBuild = require("./isBuild.js");
const require_isUseCacheFunction = require("./isUseCacheFunction.js");
// src/common/utils/nextSpan.ts
function shouldNoopSpan(callback) {
	const isBuildContext = require_isBuild.isBuild();
	const isUseCacheFunctionContext = callback ? require_isUseCacheFunction.isUseCacheFunction(callback) : false;
	if (isUseCacheFunctionContext) require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("Skipping span creation in Cache Components context");
	return isBuildContext || isUseCacheFunctionContext;
}
function createNonRecordingSpan() {
	return new _bugtrack_core.BugTrackNonRecordingSpan({
		traceId: "00000000000000000000000000000000",
		spanId: "0000000000000000"
	});
}
/**
* Next.js-specific implementation of `startSpan` that skips span creation
* in Cache Components contexts (which render at build time).
*
* When in a Cache Components context, we execute the callback with a non-recording span
* and return early without creating an actual span, since spans don't make sense at build/cache time.
*
* @param options - Options for starting the span
* @param callback - Callback function that receives the span
* @returns The return value of the callback
*/
function startSpan(options, callback) {
	if (shouldNoopSpan(callback)) return callback(createNonRecordingSpan());
	return (0, _bugtrack_core.startSpan)(options, callback);
}
/**
*
* When in a Cache Components context, we execute the callback with a non-recording span
* and return early without creating an actual span, since spans don't make sense at build/cache time.
*
* @param options - Options for starting the span
* @param callback - Callback function that receives the span and finish function
* @returns The return value of the callback
*/
function startSpanManual(options, callback) {
	if (shouldNoopSpan(callback)) {
		const nonRecordingSpan = createNonRecordingSpan();
		return callback(nonRecordingSpan, () => nonRecordingSpan.end());
	}
	return (0, _bugtrack_core.startSpanManual)(options, callback);
}
/**
*
* When in a Cache Components context, we return a non-recording span and return early
* without creating an actual span, since spans don't make sense at build/cache time.
*
* @param options - Options for starting the span
* @returns A non-recording span (in Cache Components context) or the created span
*/
function startInactiveSpan(options) {
	if (shouldNoopSpan()) return createNonRecordingSpan();
	return (0, _bugtrack_core.startInactiveSpan)(options);
}
exports.startInactiveSpan = startInactiveSpan;
exports.startSpan = startSpan;
exports.startSpanManual = startSpanManual;

//# sourceMappingURL=nextSpan.js.map