require("@bugtrack/core");
// src/runtime/utils.ts
/**
* Whether the app created this 3xx or 4xx error on purpose, for example with `createError({ statusCode: 404 })`.
*
* h3 and Nuxt (since 4.6.4) wrap any other thrown error, such as a failed upstream request, and set `unhandled: true`.
*/
function isExpectedHttpError(error) {
	const { status, statusCode, unhandled } = error;
	const code = status ?? statusCode;
	return !unhandled && code !== void 0 && code >= 300 && code < 500;
}
exports.isExpectedHttpError = isExpectedHttpError;

//# sourceMappingURL=utils.js.map