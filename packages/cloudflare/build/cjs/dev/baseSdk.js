let _bugtrack_core = require("@bugtrack/core");
const require_client = require("./client.js");
const require_flush = require("./flush.js");
const require_clientCache = require("./clientCache.js");
const require_debug_build = require("./debug-build.js");
const require_fetch = require("./integrations/fetch.js");
const require_httpServer = require("./integrations/httpServer.js");
const require_spotlight = require("./integrations/spotlight.js");
const require_transport = require("./transport.js");
const require_stacktrace = require("./vendor/stacktrace.js");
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
	const registered = _bugtrack_core.GLOBAL_OBJ.__BUGTRACK_ORCHESTRION__?.integrations;
	return registered ? [...registered.values()].map((factory) => factory()) : [];
}
/**
* Get the default integrations for the Cloudflare SDK.
* These also work on Workers-compatible runtimes without the `nodejs_compat` compatibility flag.
*/
function getDefaultIntegrations(options) {
	return [
		...options.enableDedupe === false ? [] : [(0, _bugtrack_core.dedupeIntegration)()],
		(0, _bugtrack_core.eventFiltersIntegration)(),
		(0, _bugtrack_core.functionToStringIntegration)(),
		(0, _bugtrack_core.conversationIdIntegration)(),
		(0, _bugtrack_core.linkedErrorsIntegration)(),
		require_fetch.fetchIntegration(),
		require_httpServer.httpServerIntegration(),
		(0, _bugtrack_core.requestDataIntegration)(),
		(0, _bugtrack_core.consoleIntegration)(),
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
	const cached = require_clientCache.getCachedClient();
	const cacheEnabled = options.cacheClient !== false;
	if (cacheEnabled && cached && !(0, _bugtrack_core.isClientClosed)(cached)) {
		if (require_debug_build.DEBUG_BUILD && cached.getOptions().dsn !== options.dsn) _bugtrack_core.debug.warn("[BugTrack] init() was called with a different DSN than the cached client of this isolate; the cached client keeps its DSN. Pass `cacheClient: false` for per-invocation options.");
		(0, _bugtrack_core.getCurrentScope)().update(options.initialScope);
		(0, _bugtrack_core.setCurrentClient)(cached);
		return cached;
	}
	const usesSdkDefaults = options.defaultIntegrations === void 0 || !!options._extendsDefaultIntegrations;
	if (options.defaultIntegrations === void 0) options.defaultIntegrations = getDefaultIntegrations(options);
	const invocationContext = options.ctx;
	const flushLock = !cacheEnabled && invocationContext ? require_flush.makeFlushLock(invocationContext) : void 0;
	delete options.ctx;
	const clientOptions = {
		...options,
		cacheClient: cacheEnabled,
		stackParser: (0, _bugtrack_core.stackParserFromStackParserOptions)(options.stackParser || require_stacktrace.defaultStackParser),
		integrations: (0, _bugtrack_core.getIntegrationsToSetup)(options),
		transport: options.transport || require_transport.makeCloudflareTransport,
		flushLock
	};
	/*! rollup-include-development-only */
	if (options.spotlight && !clientOptions.integrations.some(({ name }) => name === "Spotlight")) clientOptions.integrations.push(require_spotlight.spotlightIntegration({ sidecarUrl: typeof options.spotlight === "string" ? options.spotlight : void 0 }));
	/*! rollup-include-development-only-end */
	if (!cacheEnabled) (0, _bugtrack_core.getCurrentScope)().setClient(void 0);
	const client = (0, _bugtrack_core.initAndBind)(require_client.CloudflareClient, clientOptions);
	if (cacheEnabled && client) require_clientCache.cacheClient(client);
	const userIntegrations = options.integrations;
	client.on("orchestrion.module-injected", (moduleName) => {
		const factory = _bugtrack_core.GLOBAL_OBJ.__BUGTRACK_ORCHESTRION__?.integrations?.get(moduleName);
		if (!usesSdkDefaults || !factory) return;
		const integration = factory();
		if (typeof userIntegrations !== "function") {
			client.addIntegration(integration);
			return;
		}
		const kept = (0, _bugtrack_core.safeCallback)(require_debug_build.DEBUG_BUILD ? "Error in the `integrations` function, skipping a late-loaded integration:" : "", () => (0, _bugtrack_core.getIntegrationsToSetup)({
			defaultIntegrations: [integration],
			integrations: userIntegrations
		}).find(({ name }) => name === integration.name), () => void 0);
		if (kept) client.addIntegration(kept);
	});
	return client;
}
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.initBaseSdk = initBaseSdk;

//# sourceMappingURL=baseSdk.js.map