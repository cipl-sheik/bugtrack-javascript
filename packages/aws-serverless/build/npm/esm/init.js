import { HTTP_REQUEST_METHOD, URL_PATH } from "@bugtrack/conventions/attributes";
import { FUNCTION_AWS } from "@bugtrack/conventions/op";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, debug, envToBool, getSDKSource } from "@bugtrack/core";
import { getDefaultIntegrationsWithoutPerformance, initWithoutDefaultIntegrations } from "@bugtrack/node";
import { awsIntegration } from "@bugtrack/server-utils";
import { DEBUG_BUILD } from "./debug-build.js";
import { awsLambdaIntegration } from "./integration/awslambda.js";
// src/init.ts
const PREFLIGHT_AND_HEAD_INVOCATIONS = [{
	op: FUNCTION_AWS,
	attributes: { [HTTP_REQUEST_METHOD]: /^(OPTIONS|HEAD)$/ }
}];
const STATIC_ASSET_INVOCATIONS = [{
	op: FUNCTION_AWS,
	attributes: {
		[HTTP_REQUEST_METHOD]: /^GET$/,
		[URL_PATH]: /(\.(ico|png|jpg|jpeg|gif|svg|css|js|woff|woff2|ttf|eot|webp|avif)|^\/(robots\.txt|sitemap\.xml|manifest\.json|browserconfig\.xml))$/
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
		...getDefaultIntegrationsWithoutPerformance(),
		awsIntegration(),
		awsLambdaIntegration()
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
	const sdkSource = getSDKSource();
	const hasProxyOptions = hasProxyTransportOptions(options);
	const useLayerExtensionFromEnv = envToBool(process.env.BUGTRACK_LAYER_EXTENSION, { strict: true });
	const defaultUseLayerExtension = sdkSource === "aws-lambda-layer" && !options.tunnel && !hasProxyOptions;
	const useLayerExtension = options.useLayerExtension ?? useLayerExtensionFromEnv ?? defaultUseLayerExtension;
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		useLayerExtension,
		..._INTERNAL_captureOptionsSetByUser(options),
		ignoreSpans: getIgnoreSpans(options)
	};
	if (opts.useLayerExtension) {
		if (sdkSource !== "aws-lambda-layer") DEBUG_BUILD && debug.warn("The BugTrack Lambda extension is only supported when using the AWS Lambda layer.");
		else if (opts.tunnel) DEBUG_BUILD && debug.warn(`Using a custom tunnel with the BugTrack Lambda extension is not supported. Events will be tunnelled to ${opts.tunnel} and not through the extension.`);
		else if (hasProxyOptions) DEBUG_BUILD && debug.warn("BugTrack Lambda extension is disabled because `transportOptions` sets a proxy or CA certificates, which the extension cannot apply. Use the `http_proxy`/`https_proxy` and `NODE_EXTRA_CA_CERTS` environment variables instead to keep using the extension.");
		else {
			DEBUG_BUILD && debug.log("Proxying BugTrack events through the BugTrack Lambda extension");
			opts.tunnel = "http://localhost:9000/envelope";
			opts.transportOptions = {
				...opts.transportOptions,
				proxy: false
			};
		}
	}
	applySdkMetadata(opts, "aws-serverless", ["aws-serverless", "node"], sdkSource);
	return initWithoutDefaultIntegrations(opts);
}
export { getDefaultIntegrations, getIgnoreSpans, init };

//# sourceMappingURL=init.js.map