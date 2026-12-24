let _bugtrack_core = require("@bugtrack/core");
const require_client = require("./client.js");
const require_breadcrumbs = require("./integrations/breadcrumbs.js");
const require_browserapierrors = require("./integrations/browserapierrors.js");
const require_browsersession = require("./integrations/browsersession.js");
const require_culturecontext = require("./integrations/culturecontext.js");
const require_globalhandlers = require("./integrations/globalhandlers.js");
const require_httpcontext = require("./integrations/httpcontext.js");
const require_linkederrors = require("./integrations/linkederrors.js");
const require_spotlight = require("./integrations/spotlight.js");
const require_stack_parsers = require("./stack-parsers.js");
const require_fetch = require("./transports/fetch.js");
const require_normalizeStringifyValue = require("./normalizeStringifyValue.js");
const require_detectBrowserExtension = require("./utils/detectBrowserExtension.js");
const require_managedTunnel = require("./utils/managedTunnel.js");
// src/sdk.ts
/** Get the default integrations for the browser SDK. */
function getDefaultIntegrations(_options) {
	/**
	* Note: Please make sure this stays in sync with Angular SDK, which re-exports
	* `getDefaultIntegrations` but with an adjusted set of integrations.
	*/
	return [
		(0, _bugtrack_core.eventFiltersIntegration)(),
		(0, _bugtrack_core.functionToStringIntegration)(),
		(0, _bugtrack_core.conversationIdIntegration)(),
		require_browserapierrors.browserApiErrorsIntegration(),
		require_breadcrumbs.breadcrumbsIntegration(),
		(0, _bugtrack_core.consoleIntegration)(),
		require_globalhandlers.globalHandlersIntegration(),
		require_linkederrors.linkedErrorsIntegration(),
		(0, _bugtrack_core.dedupeIntegration)(),
		require_httpcontext.httpContextIntegration(),
		require_culturecontext.cultureContextIntegration(),
		require_browsersession.browserSessionIntegration()
	];
}
/**
* The BugTrack Browser SDK Client.
*
* To use this SDK, call the {@link init} function as early as possible when
* loading the web page. To set context information or send manual events, use
* the provided methods.
*
* @example
*
* ```
*
* import { init } from '@bugtrack/browser';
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
* import { addBreadcrumb } from '@bugtrack/browser';
* addBreadcrumb({
*   message: 'My Breadcrumb',
*   // ...
* });
* ```
*
* @example
*
* ```
*
* import * as BugTrack from '@bugtrack/browser';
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
* @see {@link BrowserOptions} for documentation on configuration options.
*/
function init(userOptions = {}) {
	const options = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(userOptions);
	const shouldDisableBecauseIsBrowserExtenstion = !options.skipBrowserExtensionCheck && require_detectBrowserExtension.checkAndWarnIfIsEmbeddedBrowserExtension();
	let defaultIntegrations = options.defaultIntegrations == null ? getDefaultIntegrations(options) : options.defaultIntegrations;
	/*! rollup-include-development-only */
	if (options.spotlight) {
		if (!defaultIntegrations) defaultIntegrations = [];
		const args = typeof options.spotlight === "string" ? { sidecarUrl: options.spotlight } : void 0;
		defaultIntegrations.push(require_spotlight.spotlightBrowserIntegration(args));
	}
	/*! rollup-include-development-only-end */
	const integrations = (0, _bugtrack_core.getIntegrationsToSetup)({
		integrations: options.integrations,
		defaultIntegrations
	});
	const clientOptions = {
		...options,
		...require_managedTunnel.resolveBrowserTunnelOption(options),
		enabled: shouldDisableBecauseIsBrowserExtenstion ? false : options.enabled,
		stackParser: (0, _bugtrack_core.stackParserFromStackParserOptions)(options.stackParser || require_stack_parsers.defaultStackParser),
		integrations,
		transport: options.transport || require_fetch.makeFetchTransport
	};
	(0, _bugtrack_core.setNormalizeStringifier)(require_normalizeStringifyValue.normalizeStringifyValue);
	return (0, _bugtrack_core.initAndBind)(require_client.BrowserClient, clientOptions);
}
/**
* This function is here to be API compatible with the loader.
* @hidden
*/
function forceLoad() {}
/**
* This function is here to be API compatible with the loader.
* @hidden
*/
function onLoad(callback) {
	callback();
}
exports.forceLoad = forceLoad;
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.init = init;
exports.onLoad = onLoad;

//# sourceMappingURL=sdk.js.map