let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_debug_build = require("./debug-build.js");
const require_awslambda = require("./integration/awslambda.js");
// src/init.ts
const PREFLIGHT_AND_HEAD_INVOCATIONS = [{
	op: _bugtrack_conventions_op.FUNCTION_AWS,
	attributes: { [_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: /^(OPTIONS|HEAD)$/ }
}];
const STATIC_ASSET_INVOCATIONS = [{
	op: _bugtrack_conventions_op.FUNCTION_AWS,
	attributes: {
		[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: /^GET$/,
		[_bugtrack_conventions_attributes.URL_PATH]: /(\.(ico|png|jpg|jpeg|gif|svg|css|js|woff|woff2|ttf|eot|webp|avif)|^\/(robots\.txt|sitemap\.xml|manifest\.json|browserconfig\.xml))$/
	}
}];
/**
* The Lambda extension only reads proxy settings from env vars, so it can't apply a proxy or CA certificates set in
* `transportOptions`.
*/
function hasProxyTransportOptions(options) {
	return !!(options.transportOptions?.proxy || options.transportOptions?.caCerts);
}
/**
* Get the default integrations for the AWSLambda SDK.
*/
function getDefaultIntegrations(_options) {
	return [
		...(0, _bugtrack_node.getDefaultIntegrationsWithoutPerformance)(),
		(0, _bugtrack_server_utils.awsIntegration)(),
		require_awslambda.awsLambdaIntegration()
	];
}
/**
* The `ignoreSpans` the SDK is initialized with: the user's own entries plus the default HTTP invocation filters.
*/
function getIgnoreSpans(options) {
	return [
		...options.ignoreSpans || [],
		...PREFLIGHT_AND_HEAD_INVOCATIONS,
		...options.ignoreStaticAssets === false ? [] : STATIC_ASSET_INVOCATIONS
	];
}
/**
* Initializes the BugTrack AWS Lambda SDK.
*
* @param options Configuration options for the SDK, @see {@link AWSLambdaOptions}.
*/
function init(options = {}) {
	const sdkSource = (0, _bugtrack_core.getSDKSource)();
	const hasProxyOptions = hasProxyTransportOptions(options);
	const useLayerExtensionFromEnv = (0, _bugtrack_core.envToBool)(process.env.BUGTRACK_LAYER_EXTENSION, { strict: true });
	const defaultUseLayerExtension = sdkSource === "aws-lambda-layer" && !options.tunnel && !hasProxyOptions;
	const useLayerExtension = options.useLayerExtension ?? useLayerExtensionFromEnv ?? defaultUseLayerExtension;
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		useLayerExtension,
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options),
		ignoreSpans: getIgnoreSpans(options)
	};
	if (opts.useLayerExtension) {
		if (sdkSource !== "aws-lambda-layer") require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("The BugTrack Lambda extension is only supported when using the AWS Lambda layer.");
		else if (opts.tunnel) require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn(`Using a custom tunnel with the BugTrack Lambda extension is not supported. Events will be tunnelled to ${opts.tunnel} and not through the extension.`);
		else if (hasProxyOptions) require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("BugTrack Lambda extension is disabled because `transportOptions` sets a proxy or CA certificates, which the extension cannot apply. Use the `http_proxy`/`https_proxy` and `NODE_EXTRA_CA_CERTS` environment variables instead to keep using the extension.");
		else {
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("Proxying BugTrack events through the BugTrack Lambda extension");
			opts.tunnel = "http://localhost:9000/envelope";
			opts.transportOptions = {
				...opts.transportOptions,
				proxy: false
			};
		}
	}
	(0, _bugtrack_core.applySdkMetadata)(opts, "aws-serverless", ["aws-serverless", "node"], sdkSource);
	return (0, _bugtrack_node.initWithoutDefaultIntegrations)(opts);
}
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.getIgnoreSpans = getIgnoreSpans;
exports.init = init;

//# sourceMappingURL=init.js.map