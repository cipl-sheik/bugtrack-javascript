let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_utils = require("../utils.js");
// src/runtime/utils/nuxtTracingChannelIntegration.ts
const INTEGRATION_NAME = "NuxtTracingChannel";
function isErrorPageRender({ ssrContext }) {
	return ssrContext?.error === true;
}
function startRenderSpan(payload) {
	if (!(0, _bugtrack_core.getActiveSpan)()) return;
	if (payload.streaming) return;
	const name = isErrorPageRender(payload) ? "renderErrorPage" : "renderPage";
	return (0, _bugtrack_core.startInactiveSpan)({
		name,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.nuxt.render",
			[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: name
		}
	});
}
function getMatchedRoute({ ssrContext }) {
	const matched = ssrContext?.nuxt?.$router?.currentRoute?.value?.matched;
	const path = matched?.[matched.length - 1]?.path;
	return typeof path === "string" ? path : void 0;
}
/** After a redirect in a route middleware or a plugin, Nuxt rejects the render and catches the error itself. */
function isSkippedRender(data) {
	return "error" in data && !!(data.ssrContext?.["~renderResponse"] ?? data.ssrContext?._renderResponse);
}
/**
* A component error does not reject the render. Nuxt keeps the error in the payload and throws it after the render.
* A 3xx or 4xx error that the SDK does not report is not a failure.
*/
function isFailedPageRender(payload) {
	const error = payload.ssrContext?.payload?.error;
	return !!error && !isErrorPageRender(payload) && !require_utils.isExpectedHttpError(error);
}
function setRenderResult(span, data) {
	if (isSkippedRender(data)) {
		span.setStatus({ code: _bugtrack_core.SPAN_STATUS_OK });
		span.setAttribute(_bugtrack_conventions_attributes.ERROR_TYPE, void 0);
		return;
	}
	const route = getMatchedRoute(data);
	if (route) span.setAttribute(_bugtrack_conventions_attributes.HTTP_ROUTE, route);
	if (isFailedPageRender(data)) span.setStatus({
		code: _bugtrack_core.SPAN_STATUS_ERROR,
		message: "internal_error"
	});
}
/** For a call without a key, Nuxt makes one: a hash that starts with `$`. It tells the user nothing. */
function getUserKey(key) {
	return (0, _bugtrack_core.isString)(key) && key && !key.startsWith("$") ? key : void 0;
}
function startDataSpan({ key, functionName }) {
	if (!(0, _bugtrack_core.getActiveSpan)()) return;
	const name = (0, _bugtrack_core.isString)(functionName) && functionName || "useAsyncData";
	const client = (0, _bugtrack_core.getClient)();
	const description = client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? getUserKey(key) : void 0;
	return (0, _bugtrack_core.startInactiveSpan)({
		name,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.nuxt.data",
			[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: name,
			...description && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
		}
	});
}
function setDataResult(span, data) {
	if (!("error" in data)) return;
	const error = (0, _bugtrack_core.isObjectLike)(data.error) ? data.error : {};
	const cause = (0, _bugtrack_core.isObjectLike)(error.cause) ? error.cause : {};
	if (error.name === "AbortError" || cause.name === "AbortError") {
		span.setStatus({
			code: _bugtrack_core.SPAN_STATUS_ERROR,
			message: "cancelled"
		});
		span.setAttribute(_bugtrack_conventions_attributes.ERROR_TYPE, void 0);
		return;
	}
	span.setStatus((0, _bugtrack_core.getSpanStatusFromHttpCode)(Number(error.status ?? error.statusCode)));
}
/** Makes spans from the `nuxt.*` tracing channels. Nuxt publishes nothing when the `nuxt` channel group is off. */
const nuxtTracingChannelIntegration = (0, _bugtrack_core.defineIntegration)(() => ({
	name: INTEGRATION_NAME,
	setupOnce() {
		if (!_bugtrack_server_utils.diagnosticsTracingChannel) return;
		(0, _bugtrack_server_utils.bindTracingChannelToSpan)((0, _bugtrack_server_utils.diagnosticsTracingChannel)("nuxt.render"), startRenderSpan, { beforeSpanEnd: setRenderResult });
		(0, _bugtrack_server_utils.bindTracingChannelToSpan)((0, _bugtrack_server_utils.diagnosticsTracingChannel)("nuxt.data"), startDataSpan, { beforeSpanEnd: setDataResult });
	}
}));
/** Adds the integration next to the defaults, so that an `integrations` function of the user can remove it. */
function withNuxtTracingChannelIntegration(userIntegrations) {
	return (defaultIntegrations) => {
		const integrations = [...defaultIntegrations, nuxtTracingChannelIntegration()];
		return typeof userIntegrations === "function" ? userIntegrations(integrations) : [...integrations, ...userIntegrations ?? []];
	};
}
exports.nuxtTracingChannelIntegration = nuxtTracingChannelIntegration;
exports.withNuxtTracingChannelIntegration = withNuxtTracingChannelIntegration;

//# sourceMappingURL=nuxtTracingChannelIntegration.js.map