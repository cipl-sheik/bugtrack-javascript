import { GLOBAL_OBJ, consoleIntegration, conversationIdIntegration, debug, dedupeIntegration, eventFiltersIntegration, functionToStringIntegration, getCurrentScope, getIntegrationsToSetup, initAndBind, isClientClosed, linkedErrorsIntegration, requestDataIntegration, safeCallback, setCurrentClient, stackParserFromStackParserOptions } from "@bugtrack/core";
import { CloudflareClient } from "./client.js";
import { makeFlushLock } from "./flush.js";
import { cacheClient, getCachedClient } from "./clientCache.js";
import { DEBUG_BUILD } from "./debug-build.js";
import { fetchIntegration } from "./integrations/fetch.js";
import { httpServerIntegration } from "./integrations/httpServer.js";
import { spotlightIntegration } from "./integrations/spotlight.js";
import { makeCloudflareTransport } from "./transport.js";
import { defaultStackParser } from "./vendor/stacktrace.js";
// src/baseSdk.ts
/**
* Instantiate the channel-subscriber factories the `@bugtrack/cloudflare/vite`
* plugin registered on the global marker. The plugin splices a small snippet
* into each instrumented module that `.set`s its factory here (keyed by module
* name), so the marker holds one factory per package actually bundled.
*
* The marker is read directly instead of importing the factories, so a worker
* built without the plugin — where the channels never fire — ships none of this
* code.
*/
function getRegisteredChannelIntegrations() {
	const registered = GLOBAL_OBJ.__BUGTRACK_ORCHESTRION__?.integrations;
	return registered ? [...registered.values()].map((factory) => factory()) : [];
}
/**
* Get the default integrations for the Cloudflare SDK.
* These also work on Workers-compatible runtimes without the `nodejs_compat` compatibility flag.
*/
function getDefaultIntegrations(options) {
	return [
		...options.enableDedupe === false ? [] : [dedupeIntegration()],
		eventFiltersIntegration(),
		functionToStringIntegration(),
		conversationIdIntegration(),
		linkedErrorsIntegration(),
		fetchIntegration(),
		httpServerIntegration(),
		requestDataIntegration(),
		consoleIntegration(),
		...getRegisteredChannelIntegrations()
	];
}
/**
* Initializes the Cloudflare SDK without setting up an OpenTelemetry tracer provider.
*
* Kept separate from `sdk.ts` so `@bugtrack/cloudflare/request` can load without Node.js-only
* dependencies on runtimes such as Shopify Oxygen.
*
* The client is cached and reused across invocations within the same isolate,
* unless `cacheClient: false` is passed. This avoids the
* per-invocation cost of constructing a new client, and it is what makes
* Durable Object telemetry reliable: a per-invocation client is disposed at
* the end of the handler, and in a Durable Object there is no `waitUntil`
* boundary that reliably extends execution, so spans/events that end after
* disposal would otherwise be lost.
*/
function initBaseSdk(options) {
	const cached = getCachedClient();
	const cacheEnabled = options.cacheClient !== false;
	if (cacheEnabled && cached && !isClientClosed(cached)) {
		if (DEBUG_BUILD && cached.getOptions().dsn !== options.dsn) debug.warn("[BugTrack] init() was called with a different DSN than the cached client of this isolate; the cached client keeps its DSN. Pass `cacheClient: false` for per-invocation options.");
		getCurrentScope().update(options.initialScope);
		setCurrentClient(cached);
		return cached;
	}
	const usesSdkDefaults = options.defaultIntegrations === void 0 || !!options._extendsDefaultIntegrations;
	if (options.defaultIntegrations === void 0) options.defaultIntegrations = getDefaultIntegrations(options);
	const invocationContext = options.ctx;
	const flushLock = !cacheEnabled && invocationContext ? makeFlushLock(invocationContext) : void 0;
	delete options.ctx;
	const clientOptions = {
		...options,
		cacheClient: cacheEnabled,
		stackParser: stackParserFromStackParserOptions(options.stackParser || defaultStackParser),
		integrations: getIntegrationsToSetup(options),
		transport: options.transport || makeCloudflareTransport,
		flushLock
	};
	/*! rollup-include-development-only */
	if (options.spotlight && !clientOptions.integrations.some(({ name }) => name === "Spotlight")) clientOptions.integrations.push(spotlightIntegration({ sidecarUrl: typeof options.spotlight === "string" ? options.spotlight : void 0 }));
	/*! rollup-include-development-only-end */
	if (!cacheEnabled) getCurrentScope().setClient(void 0);
	const client = initAndBind(CloudflareClient, clientOptions);
	if (cacheEnabled && client) cacheClient(client);
	const userIntegrations = options.integrations;
	client.on("orchestrion.module-injected", (moduleName) => {
		const factory = GLOBAL_OBJ.__BUGTRACK_ORCHESTRION__?.integrations?.get(moduleName);
		if (!usesSdkDefaults || !factory) return;
		const integration = factory();
		if (typeof userIntegrations !== "function") {
			client.addIntegration(integration);
			return;
		}
		const kept = safeCallback(DEBUG_BUILD ? "Error in the `integrations` function, skipping a late-loaded integration:" : "", () => getIntegrationsToSetup({
			defaultIntegrations: [integration],
			integrations: userIntegrations
		}).find(({ name }) => name === integration.name), () => void 0);
		if (kept) client.addIntegration(kept);
	});
	return client;
}
export { getDefaultIntegrations, initBaseSdk };

//# sourceMappingURL=baseSdk.js.map