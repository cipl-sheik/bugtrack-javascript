let _bugtrack_core = require("@bugtrack/core");
// src/common/nextNavigationErrorUtils.ts
const MAX_CAUSE_DEPTH = 5;
function hasDigest(subject, predicate, depth = 0) {
	if (!(0, _bugtrack_core.isError)(subject)) return false;
	const digest = subject.digest;
	if (typeof digest === "string" && predicate(digest)) return true;
	if (depth < MAX_CAUSE_DEPTH && "cause" in subject) return hasDigest(subject.cause, predicate, depth + 1);
	return false;
}
/**
* Determines whether input is a Next.js not-found error.
* https://beta.nextjs.org/docs/api-reference/notfound#notfound
*/
function isNotFoundNavigationError(subject) {
	return hasDigest(subject, (digest) => ["NEXT_NOT_FOUND", "NEXT_HTTP_ERROR_FALLBACK;404"].includes(digest));
}
/**
* Returns the HTTP status of a Next.js `forbidden()` (403) or `unauthorized()` (401) error, if input is one.
* https://nextjs.org/docs/app/api-reference/functions/forbidden
*/
function getAuthInterruptStatusCode(subject) {
	if (hasDigest(subject, (digest) => digest === "NEXT_HTTP_ERROR_FALLBACK;403")) return 403;
	if (hasDigest(subject, (digest) => digest === "NEXT_HTTP_ERROR_FALLBACK;401")) return 401;
}
/**
* Determines whether input is a Next.js redirect error.
* https://beta.nextjs.org/docs/api-reference/redirect#redirect
*/
function isRedirectNavigationError(subject) {
	return hasDigest(subject, (digest) => digest.startsWith("NEXT_REDIRECT;"));
}
const PRERENDER_CONTROL_FLOW_DIGESTS = [
	"HANGING_PROMISE_REJECTION",
	"NEXT_PRERENDER_INTERRUPTED",
	"DYNAMIC_SERVER_USAGE",
	"BAILOUT_TO_CLIENT_SIDE_RENDERING"
];
/**
* Determines whether input is one of the errors Next.js throws to steer rendering rather than to signal a failure.
*
* This mirrors the non-navigation half of Next.js' `unstable_rethrow`, which is the contract any code wrapping
* user land in a `try`/`catch` has to honor.
* https://nextjs.org/docs/app/api-reference/functions/unstable_rethrow
*/
function isPrerenderControlFlowError(subject) {
	return hasDigest(subject, (digest) => PRERENDER_CONTROL_FLOW_DIGESTS.includes(digest));
}
exports.getAuthInterruptStatusCode = getAuthInterruptStatusCode;
exports.isNotFoundNavigationError = isNotFoundNavigationError;
exports.isPrerenderControlFlowError = isPrerenderControlFlowError;
exports.isRedirectNavigationError = isRedirectNavigationError;

//# sourceMappingURL=nextNavigationErrorUtils.js.map