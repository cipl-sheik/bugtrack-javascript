import { getDefaultIntegrations, setAsyncLocalStorageAsyncContextStrategy } from "@bugtrack/cloudflare";
import { wrapRequestHandler } from "@bugtrack/cloudflare/request";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, consoleSandbox, debug, getDefaultIsolationScope, getIsolationScope, getTraceData, stripUrlQueryAndFragment } from "@bugtrack/core";
import { handleServedTunnelRequest, isServedTunnelRequest } from "@bugtrack/core/server";
import { bugtrackCaptureErrorHook } from "../hooks/captureErrorHook.js";
import { updateRouteBeforeResponse } from "../hooks/updateRouteBeforeResponse.js";
import { isCloudflareEntryWrapped } from "../utils/cloudflare-entry.js";
import { getCfProperties, getCloudflareProperties, hasCfProperty, isEventType } from "../utils/event-type-check.js";
import { withNuxtTracingChannelIntegration } from "../utils/nuxtTracingChannelIntegration.js";
import { addBugTrackPageMetaTags, recordRequestStart } from "../utils/pageMetaTags.js";
// src/runtime/plugins/bugtrack-cloudflare.server.ts
function getRequestHandlerOptions(cloudflareOptions) {
	const userOptions = _INTERNAL_captureOptionsSetByUser(cloudflareOptions);
	const options = {
		defaultIntegrations: getDefaultIntegrations(cloudflareOptions),
		_extendsDefaultIntegrations: cloudflareOptions.defaultIntegrations === void 0,
		...userOptions,
		integrations: withNuxtTracingChannelIntegration(userOptions.integrations)
	};
	applySdkMetadata(options, "nuxt", ["nuxt", "cloudflare"]);
	return options;
}
/**
* BugTrack Cloudflare Nitro plugin for when using the "cloudflare-pages" preset in Nuxt.
* This plugin automatically sets up BugTrack error monitoring and performance tracking for Cloudflare Pages projects.
*
* Instead of adding a `bugtrack.server.config.ts` file, export this plugin in the `server/plugins` directory
* with the necessary BugTrack options to enable BugTrack for your Cloudflare Pages project.
*
*
* @example Basic usage
* ```ts
* // nitro/plugins/bugtrack.ts
* import { defineNitroPlugin } from '#imports'
* import { bugtrackCloudflareNitroPlugin } from '@bugtrack/nuxt/module/plugins'
*
* export default defineNitroPlugin(bugtrackCloudflareNitroPlugin({
*   dsn: 'https://examplePublicKey@o0.ingest.bugtrack.io/0',
*   tracesSampleRate: 1.0,
* }));
* ```
*
* @example Dynamic configuration with nitroApp
* ```ts
* // nitro/plugins/bugtrack.ts
* import { defineNitroPlugin } from '#imports'
* import { bugtrackCloudflareNitroPlugin } from '@bugtrack/nuxt/module/plugins'
*
* export default defineNitroPlugin(bugtrackCloudflareNitroPlugin(nitroApp => ({
*   dsn: 'https://examplePublicKey@o0.ingest.bugtrack.io/0',
*   debug: nitroApp.h3App.options.debug
* })));
* ```
*
* @deprecated Add a `bugtrack.cloudflare.config.ts` file with the BugTrack setup to the root of the Nuxt app instead.
*
* ```ts
* // bugtrack.cloudflare.config.ts
* import { defineCloudflareOptions } from '@bugtrack/cloudflare';
*
* export default defineCloudflareOptions(env => ({
*   dsn: env.BUGTRACK_DSN,
* }));
* ```
*/
const bugtrackCloudflareNitroPlugin = (optionsOrFn) => (nitroApp) => {
	if (isCloudflareEntryWrapped()) {
		consoleSandbox(() => {
			console.warn("[BugTrack] `bugtrackCloudflareNitroPlugin` does nothing, because BugTrack sets up the SDK from `bugtrack.cloudflare.config.ts`. Remove the plugin.");
		});
		return;
	}
	const traceDataMap = /* @__PURE__ */ new WeakMap();
	const nitroV3App = nitroApp;
	const appFetch = nitroV3App.fetch;
	if (typeof nitroV3App.localFetch !== "function" && typeof appFetch === "function") {
		nitroV3App.fetch = (request) => {
			const runtime = request.runtime;
			if (!runtime?.cloudflare?.context) return appFetch(request);
			setAsyncLocalStorageAsyncContextStrategy();
			const cloudflareOptions = typeof optionsOrFn === "function" ? optionsOrFn(nitroApp) : optionsOrFn;
			return wrapRequestHandler({
				options: getRequestHandlerOptions(cloudflareOptions),
				request,
				context: runtime.cloudflare.context
			}, () => {
				setRequestTransactionName(request.method, new URL(request.url).pathname);
				return appFetch(request);
			});
		};
		nitroApp.hooks.hook("error", bugtrackCaptureErrorHook);
		return;
	}
	nitroApp.localFetch = new Proxy(nitroApp.localFetch, { async apply(handlerTarget, handlerThisArg, handlerArgs) {
		setAsyncLocalStorageAsyncContextStrategy();
		const cloudflareOptions = typeof optionsOrFn === "function" ? optionsOrFn(nitroApp) : optionsOrFn;
		const pathname = handlerArgs[0];
		const event = handlerArgs[1];
		if (!isEventType(event)) {
			debug.log("Nitro Cloudflare plugin did not detect a Cloudflare event type. Won't patch Cloudflare handler.");
			return handlerTarget.apply(handlerThisArg, handlerArgs);
		} else {
			const url = `${event.protocol}${event.protocol.endsWith(":") ? "" : ":"}//${event.host}${pathname}`;
			const request = new Request(url, {
				method: event.method,
				headers: event.headers,
				cf: getCfProperties(event)
			});
			const requestHandlerOptions = {
				options: getRequestHandlerOptions(cloudflareOptions),
				request,
				context: getCloudflareProperties(event).context
			};
			return wrapRequestHandler(requestHandlerOptions, () => {
				if (event.body && isServedTunnelRequest(request)) {
					const tunnelResponse = handleServedTunnelRequest(new Request(url, {
						method: event.method,
						headers: event.headers,
						body: event.body
					}));
					if (tunnelResponse) return tunnelResponse;
				}
				setRequestTransactionName(event.method, pathname);
				const isolationScope = getIsolationScope();
				const newIsolationScope = isolationScope === getDefaultIsolationScope() ? isolationScope.clone() : isolationScope;
				const traceData = getTraceData();
				if (traceData && Object.keys(traceData).length > 0) {
					traceDataMap.set(getCfProperties(event), traceData);
					debug.log("Stored trace data for later use in HTML meta-tags: ", traceData);
				}
				debug.log(`Patched Cloudflare handler (\`nitroApp.localFetch\`). ${isolationScope === newIsolationScope ? "Using existing" : "Created new"} isolation scope.`);
				return handlerTarget.apply(handlerThisArg, handlerArgs);
			});
		}
	} });
	nitroApp.hooks.hook("beforeResponse", updateRouteBeforeResponse);
	nitroApp.hooks.hook("request", recordRequestStart);
	nitroApp.hooks.hook("render:html", (html, { event }) => {
		let storedTraceData = void 0;
		if (event?.context && "_platform" in event.context && event.context._platform && hasCfProperty(event.context._platform)) storedTraceData = traceDataMap.get(event.context._platform.cf);
		else if (event?.context && hasCfProperty(event.context)) storedTraceData = traceDataMap.get(event.context.cf);
		if (storedTraceData && Object.keys(storedTraceData).length > 0) {
			debug.log("Using stored trace data for HTML meta-tags: ", storedTraceData);
			addBugTrackPageMetaTags(html.head, event, storedTraceData);
		} else addBugTrackPageMetaTags(html.head, event);
	});
	nitroApp.hooks.hook("error", bugtrackCaptureErrorHook);
};
/**
* Names the events of the request after its method and path until a route names them, like the `node:http`
* instrumentation does on Node. Without it, events captured outside Nitro's `error` hook have no transaction.
*/
function setRequestTransactionName(method, path) {
	getIsolationScope().setTransactionName(`${method.toUpperCase()} ${stripUrlQueryAndFragment(path)}`);
}
export { bugtrackCloudflareNitroPlugin };
