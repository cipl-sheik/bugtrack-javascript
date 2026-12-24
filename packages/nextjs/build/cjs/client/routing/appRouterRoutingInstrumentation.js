let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_react = require("@bugtrack/react");
const require_parameterization = require("../../common/utils/parameterization.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
// src/client/routing/appRouterRoutingInstrumentation.ts
/**
* Unlike `getAbsoluteUrl`, keeps a `//host/path` target protocol-relative: Next.js treats such an
* href as an external URL and navigates to that host.
*/
function getNavigationTargetUrl(href) {
	const isProtocolRelative = typeof href === "string" && href.startsWith("//");
	return (0, _bugtrack_react.getAbsoluteUrl)(isProtocolRelative ? `${_bugtrack_react.WINDOW.location.protocol}${href}` : href);
}
function setNavigationSpanUrlAttributes(span, urlPath, urlOrPath) {
	span.setAttributes({
		[_bugtrack_conventions_attributes.URL_PATH]: urlPath,
		[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(getNavigationTargetUrl(urlOrPath))
	});
}
let pendingHistoryTraversal;
let pendingHistoryTraversalTimeout;
/**
* A `back()`/`forward()` without a matching history entry never fires `popstate`. Without an expiry,
* a later unrelated `popstate` (e.g. the browser's back button) would be attributed to that stale
* router call. Browsers dispatch the `popstate` of a same-document traversal within a few
* milliseconds, so anything older than this is not the traversal we are waiting for. A timer rather
* than a timestamp comparison keeps this tolerant of a blocked main thread, which delays the
* `popstate` and the timer alike.
*/
const PENDING_HISTORY_TRAVERSAL_TIMEOUT_MS = 1e3;
function setPendingHistoryTraversal(navigationType) {
	clearTimeout(pendingHistoryTraversalTimeout);
	pendingHistoryTraversal = {
		navigationType,
		startTime: (0, _bugtrack_core.timestampInSeconds)()
	};
	pendingHistoryTraversalTimeout = setTimeout(() => {
		pendingHistoryTraversal = void 0;
	}, PENDING_HISTORY_TRAVERSAL_TIMEOUT_MS);
}
function takePendingHistoryTraversal() {
	clearTimeout(pendingHistoryTraversalTimeout);
	const traversal = pendingHistoryTraversal;
	pendingHistoryTraversal = void 0;
	return traversal;
}
/**
* This mutable keeps track of what router navigation instrumentation mechanism we are using.
*
* The default one is 'router-patch' which is a way of instrumenting that worked up until Next.js 15.3.0 was released.
* For this method we took the global router instance and simply monkey patched all the router methods like push(), replace(), and so on.
* This worked because Next.js itself called the router methods for things like the <Link /> component.
* Vercel decided that it is not good to call these public API methods from within the framework so they switched to an internal system that completely bypasses our monkey patching. This happened in 15.3.0.
*
* We raised with Vercel that this breaks our SDK so together with them we came up with an API for `instrumentation-client.ts` called `onRouterTransitionStart` that is called whenever a navigation is kicked off.
*
* Now we have the problem of version compatibility.
* For older Next.js versions we cannot use the new hook so we need to always patch the router.
* For newer Next.js versions we cannot know whether the user actually registered our handler for the `onRouterTransitionStart` hook, so we need to wait until it was called at least once before switching the instrumentation mechanism.
* The problem is, that the user may still have registered a hook and then call a patched router method.
* First, the monkey patched router method will be called, starting a navigation span, then the hook will also called.
* We need to handle this case and not create two separate navigation spans but instead update the current navigation span and then switch to the new instrumentation mode.
* This is all denoted by this `navigationRoutingMode` variable.
*/
let navigationRoutingMode = "router-patch";
const currentRouterPatchingNavigationSpanRef = { current: void 0 };
const GLOBAL_OBJ_WITH_NEXT_ROUTER = _bugtrack_core.GLOBAL_OBJ;
const globalWithInjectedBasePath = _bugtrack_core.GLOBAL_OBJ;
/** Instruments the Next.js app router for navigation. */
function appRouterInstrumentNavigation(client) {
	routerTransitionHandler = (href, navigationType) => {
		const basePath = process.env._bugtrackBasePath ?? globalWithInjectedBasePath._bugtrackBasePath;
		const normalizedHref = basePath && href.startsWith("/") && !href.startsWith(basePath) ? `${basePath}${href}` : href;
		const unparameterizedPathname = require_parameterization.stripTrailingSlash(new URL(normalizedHref, _bugtrack_react.WINDOW.location.href).pathname);
		const parameterizedPathname = (0, _bugtrack_react.resolveRoute)(normalizedHref, client);
		const spanName = parameterizedPathname ?? ((0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : unparameterizedPathname);
		if (navigationRoutingMode === "router-patch") navigationRoutingMode = "transition-start-hook";
		const currentNavigationSpan = currentRouterPatchingNavigationSpanRef.current;
		if (currentNavigationSpan) {
			currentNavigationSpan.updateName(spanName);
			currentNavigationSpan.setAttributes({
				[_bugtrack_conventions_attributes.NAVIGATION_TYPE]: `router.${navigationType}`,
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedPathname ? "route" : "url",
				...parameterizedPathname && { [_bugtrack_conventions_attributes.URL_TEMPLATE]: parameterizedPathname }
			});
			setNavigationSpanUrlAttributes(currentNavigationSpan, unparameterizedPathname, normalizedHref);
			currentRouterPatchingNavigationSpanRef.current = void 0;
		} else (0, _bugtrack_react.startBrowserTracingNavigationSpan)(client, {
			name: spanName,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.nextjs.app_router_instrumentation",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedPathname ? "route" : "url",
				[_bugtrack_conventions_attributes.NAVIGATION_TYPE]: `router.${navigationType}`,
				[_bugtrack_conventions_attributes.URL_TEMPLATE]: parameterizedPathname
			}
		}, { url: getNavigationTargetUrl(normalizedHref) });
	};
	_bugtrack_react.WINDOW.addEventListener("popstate", () => {
		const pathname = require_parameterization.stripTrailingSlash(_bugtrack_react.WINDOW.location.pathname);
		const parameterizedPathname = (0, _bugtrack_react.resolveCurrentRoute)(client);
		const spanName = parameterizedPathname ?? ((0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : pathname);
		const traversal = takePendingHistoryTraversal();
		if (!traversal && currentRouterPatchingNavigationSpanRef.current?.isRecording()) {
			currentRouterPatchingNavigationSpanRef.current.updateName(spanName);
			currentRouterPatchingNavigationSpanRef.current.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE, parameterizedPathname ? "route" : "url");
			if (parameterizedPathname) currentRouterPatchingNavigationSpanRef.current.setAttribute(_bugtrack_conventions_attributes.URL_TEMPLATE, parameterizedPathname);
			setNavigationSpanUrlAttributes(currentRouterPatchingNavigationSpanRef.current, pathname, _bugtrack_react.WINDOW.location.href);
		} else currentRouterPatchingNavigationSpanRef.current = (0, _bugtrack_react.startBrowserTracingNavigationSpan)(client, {
			name: spanName,
			startTime: traversal?.startTime,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.nextjs.app_router_instrumentation",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedPathname ? "route" : "url",
				[_bugtrack_conventions_attributes.NAVIGATION_TYPE]: traversal?.navigationType ?? "browser.popstate",
				[_bugtrack_conventions_attributes.URL_TEMPLATE]: parameterizedPathname
			}
		}, { url: _bugtrack_react.WINDOW.location.href });
	});
	let routerPatched = false;
	let triesToFindRouter = 0;
	const MAX_TRIES_TO_FIND_ROUTER = 500;
	const checkForRouterAvailabilityInterval = setInterval(() => {
		triesToFindRouter++;
		const router = GLOBAL_OBJ_WITH_NEXT_ROUTER?.next?.router;
		if (routerPatched || triesToFindRouter > MAX_TRIES_TO_FIND_ROUTER) clearInterval(checkForRouterAvailabilityInterval);
		else if (router) {
			clearInterval(checkForRouterAvailabilityInterval);
			routerPatched = true;
			patchRouter(client, router, currentRouterPatchingNavigationSpanRef);
			const globalValue = GLOBAL_OBJ_WITH_NEXT_ROUTER.next;
			if (globalValue) GLOBAL_OBJ_WITH_NEXT_ROUTER.next = new Proxy(globalValue, { set(target, p, newValue) {
				if (p === "router" && (0, _bugtrack_core.isObjectLike)(newValue)) patchRouter(client, newValue, currentRouterPatchingNavigationSpanRef);
				target[p] = newValue;
				return true;
			} });
		}
	}, 20);
}
function transactionNameifyRouterArgument(target) {
	try {
		return new URL(target, "http://example.com/").pathname;
	} catch {
		return "/";
	}
}
const patchedRouters = /* @__PURE__ */ new WeakSet();
function patchRouter(client, router, currentNavigationSpanRef) {
	if (patchedRouters.has(router)) return;
	patchedRouters.add(router);
	[
		"back",
		"forward",
		"push",
		"replace"
	].forEach((routerFunctionName) => {
		if (router?.[routerFunctionName]) router[routerFunctionName] = new Proxy(router[routerFunctionName], { apply(target, thisArg, argArray) {
			if (navigationRoutingMode !== "router-patch") return target.apply(thisArg, argArray);
			if (routerFunctionName === "back" || routerFunctionName === "forward") {
				setPendingHistoryTraversal(`router.${routerFunctionName}`);
				return target.apply(thisArg, argArray);
			}
			const href = argArray[0];
			const basePath = process.env._bugtrackBasePath ?? globalWithInjectedBasePath._bugtrackBasePath;
			const normalizedHref = basePath && typeof href === "string" && href.startsWith("/") && !href.startsWith(basePath) ? `${basePath}${href}` : href;
			const transactionName = require_parameterization.stripTrailingSlash(transactionNameifyRouterArgument(normalizedHref));
			const parameterizedPathname = (0, _bugtrack_react.resolveRoute)(transactionName, client);
			currentNavigationSpanRef.current = (0, _bugtrack_react.startBrowserTracingNavigationSpan)(client, {
				name: parameterizedPathname ?? ((0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : transactionName),
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.nextjs.app_router_instrumentation",
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedPathname ? "route" : "url",
					[_bugtrack_conventions_attributes.NAVIGATION_TYPE]: `router.${routerFunctionName}`,
					[_bugtrack_conventions_attributes.URL_TEMPLATE]: parameterizedPathname
				}
			}, { url: getNavigationTargetUrl(normalizedHref) });
			return target.apply(thisArg, argArray);
		} });
	});
}
let routerTransitionHandler = void 0;
/**
* A handler for Next.js' `onRouterTransitionStart` hook in `instrumentation-client.ts` to record navigation spans in BugTrack.
*/
function captureRouterTransitionStart(href, navigationType) {
	if (routerTransitionHandler) routerTransitionHandler(href, navigationType);
}
exports.appRouterInstrumentNavigation = appRouterInstrumentNavigation;
exports.captureRouterTransitionStart = captureRouterTransitionStart;

//# sourceMappingURL=appRouterRoutingInstrumentation.js.map