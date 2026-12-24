let _bugtrack_core = require("@bugtrack/core");
// src/common/utils.ts
/**
* Get route.id from a load event without triggering SvelteKit's route proxy
* (which would cause unwanted invalidations). Uses `untrack` when available (SvelteKit 2+),
* otherwise falls back to getOwnPropertyDescriptor for SvelteKit 1.x.
*/
function getRouteId(event) {
	if (typeof event.untrack === "function") return event.untrack(() => event.route?.id ?? void 0);
	const route = event.route;
	if (!route) return;
	const fromDescriptor = Object.getOwnPropertyDescriptor(route, "id")?.value;
	if (fromDescriptor !== void 0 && fromDescriptor !== null) return fromDescriptor;
}
/**
* Get url.pathname from a load event without making the load depend on the URL.
* Without `untrack`, calls the native getter to skip SvelteKit's tracking getter on `event.url`.
*/
function getPathname(event) {
	if (typeof event.untrack === "function") return event.untrack(() => event.url.pathname);
	return Reflect.get(URL.prototype, "pathname", event.url);
}
/**
* Determines if a thrown "error" is a Redirect object which SvelteKit users can throw to redirect to another route
* see: https://kit.svelte.dev/docs/modules#sveltejs-kit-redirect
* @param error the potential redirect error
*/
function isRedirect(error) {
	if (error == null || typeof error !== "object") return false;
	const hasValidLocation = "location" in error && typeof error.location === "string";
	const hasValidStatus = "status" in error && typeof error.status === "number" && error.status >= 300 && error.status <= 308;
	return hasValidLocation && hasValidStatus;
}
/**
* Determines if a thrown "error" is a HttpError
*/
function isHttpError(err) {
	return (0, _bugtrack_core.isObjectLike)(err) && "status" in err && "body" in err;
}
exports.getPathname = getPathname;
exports.getRouteId = getRouteId;
exports.isHttpError = isHttpError;
exports.isRedirect = isRedirect;

//# sourceMappingURL=utils.js.map