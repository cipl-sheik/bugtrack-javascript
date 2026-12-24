import { GLOBAL_OBJ, NAVIGATION_SPAN_NAME_FALLBACK, filterCollectedUrl, hasSpanStreamingEnabled, isObjectLike, timestampInSeconds } from "@bugtrack/core";
import { WINDOW, getAbsoluteUrl, resolveCurrentRoute, resolveRoute, startBrowserTracingNavigationSpan } from "@bugtrack/react";
import { stripTrailingSlash } from "../../common/utils/parameterization.js";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, NAVIGATION_TYPE, URL_FULL, URL_PATH, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { NAVIGATION } from "@bugtrack/conventions/op";
// src/client/routing/appRouterRoutingInstrumentation.ts
/**
* Unlike `getAbsoluteUrl`, keeps a `//host/path` target protocol-relative: Next.js treats such an
* href as an external URL and navigates to that host.
*/
function getNavigationTargetUrl(href) {
	const isProtocolRelative = typeof href === "string" && href.startsWith("//");
	return getAbsoluteUrl(isProtocolRelative ? `${WINDOW.location.protocol}${href}` : href);
}
function setNavigationSpanUrlAttributes(span, urlPath, urlOrPath) {
	span.setAttributes({
		[URL_PATH]: urlPath,
		[URL_FULL]: filterCollectedUrl(getNavigationTargetUrl(urlOrPath))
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
		startTime: timestampInSeconds()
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
const GLOBAL_OBJ_WITH_NEXT_ROUTER = GLOBAL_OBJ;
const globalWithInjectedBasePath = GLOBAL_OBJ;
/** Instruments the Next.js app router for navigation. */
function appRouterInstrumentNavigation(client) {
	routerTransitionHandler = (href, navigationType) => {
		const basePath = process.env._bugtrackBasePath ?? globalWithInjectedBasePath._bugtrackBasePath;
		const normalizedHref = basePath && href.startsWith("/") && !href.startsWith(basePath) ? `${basePath}${href}` : href;
		const unparameterizedPathname = stripTrailingSlash(new URL(normalizedHref, WINDOW.location.href).pathname);
		const parameterizedPathname = resolveRoute(normalizedHref, client);
		const spanName = parameterizedPathname ?? (hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : unparameterizedPathname);
		if (navigationRoutingMode === "router-patch") navigationRoutingMode = "transition-start-hook";
		const currentNavigationSpan = currentRouterPatchingNavigationSpanRef.current;
		if (currentNavigationSpan) {
			currentNavigationSpan.updateName(spanName);
			currentNavigationSpan.setAttributes({
				[NAVIGATION_TYPE]: `router.${navigationType}`,
				[BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedPathname ? "route" : "url",
				...parameterizedPathname && { [URL_TEMPLATE]: parameterizedPathname }
			});
			setNavigationSpanUrlAttributes(currentNavigationSpan, unparameterizedPathname, normalizedHref);
			currentRouterPatchingNavigationSpanRef.current = void 0;
		} else startBrowserTracingNavigationSpan(client, {
			name: spanName,
			attributes: {
				[BUGTRACK_OP]: NAVIGATION,
				[BUGTRACK_ORIGIN]: "auto.navigation.nextjs.app_router_instrumentation",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedPathname ? "route" : "url",
				[NAVIGATION_TYPE]: `router.${navigationType}`,
				[URL_TEMPLATE]: parameterizedPathname
			}
		}, { url: getNavigationTargetUrl(normalizedHref) });
	};
	WINDOW.addEventListener("popstate", () => {
		const pathname = stripTrailingSlash(WINDOW.location.pathname);
		const parameterizedPathname = resolveCurrentRoute(client);
		const spanName = parameterizedPathname ?? (hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : pathname);
		const traversal = takePendingHistoryTraversal();
		if (!traversal && currentRouterPatchingNavigationSpanRef.current?.isRecording()) {
			currentRouterPatchingNavigationSpanRef.current.updateName(spanName);
			currentRouterPatchingNavigationSpanRef.current.setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, parameterizedPathname ? "route" : "url");
			if (parameterizedPathname) currentRouterPatchingNavigationSpanRef.current.setAttribute(URL_TEMPLATE, parameterizedPathname);
			setNavigationSpanUrlAttributes(currentRouterPatchingNavigationSpanRef.current, pathname, WINDOW.location.href);
		} else currentRouterPatchingNavigationSpanRef.current = startBrowserTracingNavigationSpan(client, {
			name: spanName,
			startTime: traversal?.startTime,
			attributes: {
				[BUGTRACK_ORIGIN]: "auto.navigation.nextjs.app_router_instrumentation",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedPathname ? "route" : "url",
				[NAVIGATION_TYPE]: traversal?.navigationType ?? "browser.popstate",
				[URL_TEMPLATE]: parameterizedPathname
			}
		}, { url: WINDOW.location.href });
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
				if (p === "router" && isObjectLike(newValue)) patchRouter(client, newValue, currentRouterPatchingNavigationSpanRef);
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
			const transactionName = stripTrailingSlash(transactionNameifyRouterArgument(normalizedHref));
			const parameterizedPathname = resolveRoute(transactionName, client);
			currentNavigationSpanRef.current = startBrowserTracingNavigationSpan(client, {
				name: parameterizedPathname ?? (hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : transactionName),
				attributes: {
					[BUGTRACK_OP]: NAVIGATION,
					[BUGTRACK_ORIGIN]: "auto.navigation.nextjs.app_router_instrumentation",
					[BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedPathname ? "route" : "url",
					[NAVIGATION_TYPE]: `router.${routerFunctionName}`,
					[URL_TEMPLATE]: parameterizedPathname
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
export { appRouterInstrumentNavigation, captureRouterTransitionStart };

//# sourceMappingURL=appRouterRoutingInstrumentation.js.map