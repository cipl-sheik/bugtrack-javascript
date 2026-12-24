const require_runtime = require("./_virtual/_rolldown/runtime.js");
let node_os = require("node:os");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
const require_bunserver = require("./integrations/bunserver.js");
const require_fetch = require("./integrations/fetch.js");
const require_index = require("./transports/index.js");
const require_bunHttpServer = require("./integrations/bunHttpServer.js");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
let _bugtrack_server_runtime_injection_bun = require("@bugtrack/server-runtime-injection/bun");
node_os = require_runtime.__toESM(node_os);
// src/sdk.ts
/**
* The tracing integrations for bun, added whenever spans are enabled. Most of them listen on
* the orchestrion diagnostics channels, which only exist when the app is built with
* `@bugtrack/bun/plugin`, or runs in `bun run` on Bun 1.5 or later. Otherwise, those
* integrations stay installed but create no spans.
*/
function getPerformanceIntegrations(options) {
	if (!(0, _bugtrack_core.hasSpansEnabled)(options)) return [];
	return (0, _bugtrack_server_utils.getTracingIntegrations)();
}
/** Get the default integrations for the Bun SDK, excluding performance integrations. */
function getDefaultIntegrationsWithoutPerformance() {
	return [
		(0, _bugtrack_core.eventFiltersIntegration)(),
		(0, _bugtrack_core.functionToStringIntegration)(),
		(0, _bugtrack_core.linkedErrorsIntegration)(),
		(0, _bugtrack_core.dedupeIntegration)(),
		(0, _bugtrack_core.requestDataIntegration)(),
		(0, _bugtrack_node.systemErrorIntegration)(),
		(0, _bugtrack_core.conversationIdIntegration)(),
		(0, _bugtrack_node.consoleIntegration)(),
		(0, _bugtrack_node.httpIntegration)(),
		require_fetch.fetchIntegration(),
		(0, _bugtrack_node.onUncaughtExceptionIntegration)(),
		(0, _bugtrack_node.onUnhandledRejectionIntegration)(),
		(0, _bugtrack_node.contextLinesIntegration)(),
		(0, _bugtrack_node.nodeContextIntegration)(),
		(0, _bugtrack_node.modulesIntegration)(),
		(0, _bugtrack_node.processSessionIntegration)(),
		...(0, _bugtrack_server_utils.getErrorIntegrations)(),
		require_bunserver.bunServerIntegration(),
		require_bunHttpServer.bunHttpServerIntegration()
	];
}
/** Get the default integrations for the Bun SDK. */
function getDefaultIntegrations(options) {
	return [...getDefaultIntegrationsWithoutPerformance(), ...getPerformanceIntegrations(options)];
}
/**
* The BugTrack Bun SDK Client.
*
* To use this SDK, call the {@link init} function as early as possible in the
* main entry module. To set context information or send manual events, use the
* provided methods.
*
* @example
* ```
*
* const { init } = require('@bugtrack/bun');
*
* init({
*   dsn: '__DSN__',
*   // ...
* });
* ```
*
* @example
* ```
*
* const { addBreadcrumb } = require('@bugtrack/node');
* addBreadcrumb({
*   message: 'My Breadcrumb',
*   // ...
* });
* ```
*
* @example
* ```
*
* const BugTrack = require('@bugtrack/node');
* BugTrack.captureMessage('Hello, world!');
* BugTrack.captureException(new Error('Good bye'));
* BugTrack.captureEvent({
*   message: 'Manual',
*   stacktrace: [
*     // ...
*   ],
* });
* ```
*
* @see {@link BunOptions} for documentation on configuration options.
*/
function init(userOptions = {}) {
	return _init(userOptions, getDefaultIntegrations);
}
/**
* Initialize BugTrack for Bun, without any integrations added by default.
*/
function initWithoutDefaultIntegrations(userOptions = {}) {
	return _init(userOptions, () => []);
}
/**
* Internal initialization function.
*/
function _init(userOptions = {}, getDefaultIntegrationsImpl) {
	(0, _bugtrack_core.applySdkMetadata)(userOptions, "bun");
	const options = {
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(userOptions),
		platform: "javascript",
		runtime: userOptions.runtime || {
			name: "bun",
			version: typeof Bun !== "undefined" ? Bun.version : "unknown"
		},
		serverName: userOptions.serverName || global.process.env.BUGTRACK_NAME || node_os.hostname()
	};
	options.transport = options.transport || require_index.makeFetchTransport;
	if (options.defaultIntegrations === void 0) options.defaultIntegrations = getDefaultIntegrationsImpl(options);
	if ((typeof __BUGTRACK_CHANNEL_INJECTION__ === "undefined" || __BUGTRACK_CHANNEL_INJECTION__) && options.enableRuntimeChannelInjection !== false) (0, _bugtrack_server_runtime_injection_bun.registerBunRuntimeInjection)();
	return (0, _bugtrack_node.init)(options);
}
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.getDefaultIntegrationsWithoutPerformance = getDefaultIntegrationsWithoutPerformance;
exports.init = init;
exports.initWithoutDefaultIntegrations = initWithoutDefaultIntegrations;

//# sourceMappingURL=sdk.js.map