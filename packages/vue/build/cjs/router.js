let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
// src/router.ts
/**
* Instrument the Vue router to create navigation spans.
*/
function instrumentVueRouter(router, options, startNavigationSpanFn) {
	let hasHandledFirstPageLoad = false;
	const isLegacyRouter = "mode" in router;
	router.onError((error) => (0, _bugtrack_browser.captureException)(error, { mechanism: {
		handled: false,
		type: "auto.function.vue.router"
	} }));
	router.beforeEach((to, _from, ...rest) => {
		const activePageLoadSpan = !hasHandledFirstPageLoad ? getActivePageLoadSpan() : void 0;
		const attributes = {};
		for (const key of Object.keys(to.params)) {
			attributes[`${_bugtrack_conventions_attributes.URL_PATH_PARAMETER_KEY_BASE}.${key}`] = to.params[key];
			attributes[`${_bugtrack_conventions_attributes.PARAMS_KEY_BASE}.${key}`] = to.params[key];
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
		if (transactionSource === "route") attributes[_bugtrack_conventions_attributes.URL_TEMPLATE] = spanName;
		if (to.name) attributes[_bugtrack_conventions_attributes.ROUTER_NAVIGATION_ROUTE_ID] = to.name.toString();
		(0, _bugtrack_core.getCurrentScope)().setTransactionName(spanName);
		if (options.instrumentPageLoad && activePageLoadSpan) {
			if ((0, _bugtrack_core.spanToJSON)(activePageLoadSpan).attributes[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE] !== "custom") {
				const client = (0, _bugtrack_core.getClient)();
				const isUnparameterizedStreamedPageload = transactionSource === "url" && !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
				activePageLoadSpan.updateName(isUnparameterizedStreamedPageload ? _bugtrack_core.PAGELOAD_SPAN_NAME_FALLBACK : spanName);
				activePageLoadSpan.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE, transactionSource);
			}
			activePageLoadSpan.setAttributes({
				...attributes,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.pageload.vue"
			});
			hasHandledFirstPageLoad = true;
		}
		if (options.instrumentNavigation && !activePageLoadSpan) {
			const client = (0, _bugtrack_core.getClient)();
			startNavigationSpanFn({
				name: transactionSource === "url" && !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : spanName,
				attributes: {
					...attributes,
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.vue",
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: transactionSource
				}
			}, (0, _bugtrack_browser.getAbsoluteUrl)(to.fullPath ?? to.path));
		}
		if (isLegacyRouter) {
			const next = rest[0];
			if (typeof next === "function") next();
		}
	});
}
function getActivePageLoadSpan() {
	const span = (0, _bugtrack_core.getActiveSpan)();
	const rootSpan = span && (0, _bugtrack_core.getRootSpan)(span);
	if (!rootSpan) return;
	return (0, _bugtrack_core.spanToJSON)(rootSpan).attributes[_bugtrack_conventions_attributes.BUGTRACK_OP] === "pageload" ? rootSpan : void 0;
}
exports.instrumentVueRouter = instrumentVueRouter;

//# sourceMappingURL=router.js.map