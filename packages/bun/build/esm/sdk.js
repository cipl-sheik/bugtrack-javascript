import * as os from "node:os";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, conversationIdIntegration, dedupeIntegration, eventFiltersIntegration, functionToStringIntegration, hasSpansEnabled, linkedErrorsIntegration, requestDataIntegration } from "@bugtrack/core";
import { consoleIntegration, contextLinesIntegration, httpIntegration, init as init$1, modulesIntegration, nodeContextIntegration, onUncaughtExceptionIntegration, onUnhandledRejectionIntegration, processSessionIntegration, systemErrorIntegration } from "@bugtrack/node";
import { bunServerIntegration } from "./integrations/bunserver.js";
import { fetchIntegration } from "./integrations/fetch.js";
import { makeFetchTransport } from "./transports/index.js";
import { bunHttpServerIntegration } from "./integrations/bunHttpServer.js";
import { getErrorIntegrations, getTracingIntegrations } from "@bugtrack/server-utils";
import { registerBunRuntimeInjection } from "@bugtrack/server-runtime-injection/bun";
// src/sdk.ts
/**
* The tracing integrations for bun, added whenever spans are enabled. Most of them listen on
* the orchestrion diagnostics channels, which only exist when the app is built with
* `@bugtrack/bun/plugin`, or runs in `bun run` on Bun 1.5 or later. Otherwise, those
* integrations stay installed but create no spans.
*/
function getPerformanceIntegrations(options) {
	if (!hasSpansEnabled(options)) return [];
	return getTracingIntegrations();
}
/** Get the default integrations for the Bun SDK, excluding performance integrations. */
function getDefaultIntegrationsWithoutPerformance() {
	return [
		eventFiltersIntegration(),
		functionToStringIntegration(),
		linkedErrorsIntegration(),
		dedupeIntegration(),
		requestDataIntegration(),
		systemErrorIntegration(),
		conversationIdIntegration(),
		consoleIntegration(),
		httpIntegration(),
		fetchIntegration(),
		onUncaughtExceptionIntegration(),
		onUnhandledRejectionIntegration(),
		contextLinesIntegration(),
		nodeContextIntegration(),
		modulesIntegration(),
		processSessionIntegration(),
		...getErrorIntegrations(),
		bunServerIntegration(),
		bunHttpServerIntegration()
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
	applySdkMetadata(userOptions, "bun");
	const options = {
		..._INTERNAL_captureOptionsSetByUser(userOptions),
		platform: "javascript",
		runtime: userOptions.runtime || {
			name: "bun",
			version: typeof Bun !== "undefined" ? Bun.version : "unknown"
		},
		serverName: userOptions.serverName || global.process.env.BUGTRACK_NAME || os.hostname()
	};
	options.transport = options.transport || makeFetchTransport;
	if (options.defaultIntegrations === void 0) options.defaultIntegrations = getDefaultIntegrationsImpl(options);
	if ((typeof __BUGTRACK_CHANNEL_INJECTION__ === "undefined" || __BUGTRACK_CHANNEL_INJECTION__) && options.enableRuntimeChannelInjection !== false) registerBunRuntimeInjection();
	return init$1(options);
}
export { getDefaultIntegrations, getDefaultIntegrationsWithoutPerformance, init, initWithoutDefaultIntegrations };

//# sourceMappingURL=sdk.js.map