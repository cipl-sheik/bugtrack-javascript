import { captureException, getAbsoluteUrl } from "@bugtrack/browser";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, PARAMS_KEY_BASE, ROUTER_NAVIGATION_ROUTE_ID, URL_PATH_PARAMETER_KEY_BASE, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { NAVIGATION } from "@bugtrack/conventions/op";
import { NAVIGATION_SPAN_NAME_FALLBACK, PAGELOAD_SPAN_NAME_FALLBACK, getActiveSpan as getActiveSpan$1, getClient as getClient$1, getCurrentScope, getRootSpan, hasSpanStreamingEnabled, spanToJSON } from "@bugtrack/core";
// src/router.ts
/**
* Instrument the Vue router to create navigation spans.
*/
function instrumentVueRouter(router, options, startNavigationSpanFn) {
	let hasHandledFirstPageLoad = false;
	const isLegacyRouter = "mode" in router;
	router.onError((error) => captureException(error, { mechanism: {
		handled: false,
		type: "auto.function.vue.router"
	} }));
	router.beforeEach((to, _from, ...rest) => {
		const activePageLoadSpan = !hasHandledFirstPageLoad ? getActivePageLoadSpan() : void 0;
		const attributes = {};
		for (const key of Object.keys(to.params)) {
			attributes[`${URL_PATH_PARAMETER_KEY_BASE}.${key}`] = to.params[key];
			attributes[`${PARAMS_KEY_BASE}.${key}`] = to.params[key];
		}
		for (const key of Object.keys(to.query)) {
			const value = to.query[key];
			if (value) attributes[`query.${key}`] = value;
		}
		let spanName = to.path;
		let transactionSource = "url";
		if (to.name && options.routeLabel !== "path") {
			spanName = to.name.toString();
			transactionSource = "custom";
		} else if (to.matched.length > 0) {
			const lastIndex = to.matched.length - 1;
			spanName = to.matched[lastIndex].path;
			transactionSource = "route";
		}
		if (transactionSource === "route") attributes[URL_TEMPLATE] = spanName;
		if (to.name) attributes[ROUTER_NAVIGATION_ROUTE_ID] = to.name.toString();
		getCurrentScope().setTransactionName(spanName);
		if (options.instrumentPageLoad && activePageLoadSpan) {
			if (spanToJSON(activePageLoadSpan).attributes[BUGTRACK_SEGMENT_NAME_SOURCE] !== "custom") {
				const client = getClient$1();
				const isUnparameterizedStreamedPageload = transactionSource === "url" && !!client && hasSpanStreamingEnabled(client);
				activePageLoadSpan.updateName(isUnparameterizedStreamedPageload ? PAGELOAD_SPAN_NAME_FALLBACK : spanName);
				activePageLoadSpan.setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, transactionSource);
			}
			activePageLoadSpan.setAttributes({
				...attributes,
				[BUGTRACK_ORIGIN]: "auto.pageload.vue"
			});
			hasHandledFirstPageLoad = true;
		}
		if (options.instrumentNavigation && !activePageLoadSpan) {
			const client = getClient$1();
			startNavigationSpanFn({
				name: transactionSource === "url" && !!client && hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : spanName,
				attributes: {
					...attributes,
					[BUGTRACK_OP]: NAVIGATION,
					[BUGTRACK_ORIGIN]: "auto.navigation.vue",
					[BUGTRACK_SEGMENT_NAME_SOURCE]: transactionSource
				}
			}, getAbsoluteUrl(to.fullPath ?? to.path));
		}
		if (isLegacyRouter) {
			const next = rest[0];
			if (typeof next === "function") next();
		}
	});
}
function getActivePageLoadSpan() {
	const span = getActiveSpan$1();
	const rootSpan = span && getRootSpan(span);
	if (!rootSpan) return;
	return spanToJSON(rootSpan).attributes[BUGTRACK_OP] === "pageload" ? rootSpan : void 0;
}
export { instrumentVueRouter };

//# sourceMappingURL=router.js.map