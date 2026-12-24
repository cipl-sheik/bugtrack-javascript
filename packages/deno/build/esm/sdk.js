import { _INTERNAL_captureOptionsSetByUser, consoleIntegration, conversationIdIntegration, createStackParser, dedupeIntegration, eventFiltersIntegration, functionToStringIntegration, getIntegrationsToSetup, hasSpansEnabled, initAndBind, linkedErrorsIntegration, requestDataIntegration, stackParserFromStackParserOptions } from "@bugtrack/core";
import { createGetModuleFromFilename, detectOrchestrionSetup, getErrorIntegrations, getTracingIntegrations } from "@bugtrack/server-utils";
import { DenoClient } from "./client.js";
import { nodeStackLineParser } from "@bugtrack/core/server";
import { breadcrumbsIntegration } from "./integrations/breadcrumbs.js";
import { denoContextIntegration } from "./integrations/context.js";
import { contextLinesIntegration } from "./integrations/contextlines.js";
import { denoServeIntegration } from "./integrations/deno-serve.js";
import { fetchIntegration } from "./integrations/fetch.js";
import { denoHttpIntegration } from "./integrations/http.js";
import { globalHandlersIntegration } from "./integrations/globalhandlers.js";
import { modulesIntegration } from "./integrations/modules.js";
import { normalizePathsIntegration } from "./integrations/normalizepaths.js";
import { setupOpenTelemetryTracer } from "./opentelemetry/tracer.js";
import { makeFetchTransport } from "./transports/index.js";
// src/sdk.ts
/** Get the default integrations for the Deno SDK, excluding performance integrations. */
function getDefaultIntegrationsWithoutPerformance() {
	return [
		eventFiltersIntegration(),
		requestDataIntegration(),
		functionToStringIntegration(),
		linkedErrorsIntegration(),
		dedupeIntegration(),
		conversationIdIntegration(),
		breadcrumbsIntegration(),
		consoleIntegration(),
		denoContextIntegration(),
		denoServeIntegration(),
		fetchIntegration(),
		denoHttpIntegration(),
		contextLinesIntegration(),
		modulesIntegration(),
		normalizePathsIntegration(),
		globalHandlersIntegration(),
		...getErrorIntegrations()
	];
}
/** Get the default integrations for the Deno SDK. */
function getDefaultIntegrations(options) {
	return [...getDefaultIntegrationsWithoutPerformance(), ...hasSpansEnabled(options) ? getTracingIntegrations() : []];
}
const defaultStackParser = createStackParser(nodeStackLineParser(createGetModuleFromFilename()));
/**
* The BugTrack Deno SDK Client.
*
* To use this SDK, call the {@link init} function as early as possible in the
* main entry module. To set context information or send manual events, use the
* provided methods.
*
* @example
* ```
*
* import { init } from 'npm:@bugtrack/deno';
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
* import { addBreadcrumb } from 'npm:@bugtrack/deno';
* addBreadcrumb({
*   message: 'My Breadcrumb',
*   // ...
* });
* ```
*
* @example
* ```
*
* import * as BugTrack from 'npm:@bugtrack/deno';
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
* @see {@link DenoOptions} for documentation on configuration options.
*/
function init(options = {}) {
	return _init(options, getDefaultIntegrations);
}
/**
* Initialize BugTrack for Deno, without any integrations added by default.
*/
function initWithoutDefaultIntegrations(options = {}) {
	return _init(options, () => []);
}
function _init(userOptions, getDefaultIntegrationsImpl) {
	const options = _INTERNAL_captureOptionsSetByUser(userOptions);
	const defaultIntegrations = options.defaultIntegrations ?? getDefaultIntegrationsImpl(options);
	const clientOptions = {
		...options,
		sendClientReports: options.sendClientReports ?? true,
		stackParser: stackParserFromStackParserOptions(options.stackParser || defaultStackParser),
		integrations: getIntegrationsToSetup({
			integrations: options.integrations,
			defaultIntegrations
		}),
		transport: options.transport || makeFetchTransport
	};
	const client = initAndBind(DenoClient, clientOptions);
	client.startClientReportTracking();
	if (options.enableOpenTelemetrySetup ?? true) setupOpenTelemetryTracer();
	detectOrchestrionSetup();
	return client;
}
export { getDefaultIntegrations, getDefaultIntegrationsWithoutPerformance, init, initWithoutDefaultIntegrations };

//# sourceMappingURL=sdk.js.map