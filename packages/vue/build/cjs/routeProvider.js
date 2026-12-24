let _bugtrack_browser = require("@bugtrack/browser");
// src/routeProvider.ts
/**
* Builds a route provider from a `vue-router` instance, however the SDK got hold of one.
*
* The router is looked up per call rather than captured once, because `app.use(router)` may run
* either side of `BugTrack.init()` and only the app itself is guaranteed to exist by then.
*/
function createVueRouteProvider(getRouter) {
	return (0, _bugtrack_browser.createUrlRouteProvider)((url) => {
		const router = getRouter();
		const resolved = router?.resolve?.(getRouterLocation(router, url));
		if (!resolved) return;
		const route = "matched" in resolved ? resolved : resolved.route;
		return route.matched[route.matched.length - 1]?.path;
	});
}
/**
* Reads the router `vue-router` installed onto a Vue app.
*/
function getRouterFromApp(app) {
	return (Array.isArray(app) ? app[0] : app)?.config?.globalProperties?.$router;
}
/**
* Vue 2 only exposes the router on instances, not on the constructor passed to `init`, so this picks it
* up from the root instance (`new Vue({ router })`) as it is created.
*/
function captureRouterFromVue(Vue) {
	let router;
	Vue.mixin({ beforeCreate() {
		router = router || this.$options.router;
	} });
	return () => router;
}
/**
* `resolve` matches the router's own location rather than the browser's: the hash in hash mode, and
* the path without the router's base otherwise. Mirrors vue-router's `createCurrentLocation`.
*/
function getRouterLocation(router, { pathname, search, hash }) {
	const base = router.options?.history?.base ?? router.history?.base ?? "";
	const hashPos = base.indexOf("#");
	if (hashPos > -1 || router.mode === "hash") {
		const hashBase = hashPos > -1 ? base.slice(hashPos) : "#";
		const path = hash.slice(hash.startsWith(hashBase) ? hashBase.length : 1);
		return path.startsWith("/") ? path : `/${path}`;
	}
	return `${base && pathname.toLowerCase().startsWith(base.toLowerCase()) ? pathname.slice(base.length) || "/" : pathname}${search}${hash}`;
}
exports.captureRouterFromVue = captureRouterFromVue;
exports.createVueRouteProvider = createVueRouteProvider;
exports.getRouterFromApp = getRouterFromApp;

//# sourceMappingURL=routeProvider.js.map