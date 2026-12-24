import { BUGTRACK_DESCRIPTION, BUGTRACK_OP, BUGTRACK_ORIGIN, CODE_FUNCTION_NAME, ERROR_TYPE, HTTP_ROUTE } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
import { SPAN_STATUS_ERROR, SPAN_STATUS_OK, defineIntegration, getActiveSpan, getClient, getSpanStatusFromHttpCode, hasSpanStreamingEnabled, isObjectLike, isString, startInactiveSpan } from "@bugtrack/core";
import { bindTracingChannelToSpan, diagnosticsTracingChannel } from "@bugtrack/server-utils";
import { isExpectedHttpError } from "../utils.js";
// src/runtime/utils/nuxtTracingChannelIntegration.ts
const INTEGRATION_NAME = "NuxtTracingChannel";
function isErrorPageRender({ ssrContext }) {
	return ssrContext?.error === true;
}
function startRenderSpan(payload) {
	if (!getActiveSpan()) return;
	if (payload.streaming) return;
	const name = isErrorPageRender(payload) ? "renderErrorPage" : "renderPage";
	return startInactiveSpan({
		name,
		attributes: {
			[BUGTRACK_OP]: FUNCTION,
			[BUGTRACK_ORIGIN]: "auto.function.nuxt.render",
			[CODE_FUNCTION_NAME]: name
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
	return !!error && !isErrorPageRender(payload) && !isExpectedHttpError(error);
}
function setRenderResult(span, data) {
	if (isSkippedRender(data)) {
		span.setStatus({ code: SPAN_STATUS_OK });
		span.setAttribute(ERROR_TYPE, void 0);
		return;
	}
	const route = getMatchedRoute(data);
	if (route) span.setAttribute(HTTP_ROUTE, route);
	if (isFailedPageRender(data)) span.setStatus({
		code: SPAN_STATUS_ERROR,
		message: "internal_error"
	});
}
/** For a call without a key, Nuxt makes one: a hash that starts with `$`. It tells the user nothing. */
function getUserKey(key) {
	return isString(key) && key && !key.startsWith("$") ? key : void 0;
}
function startDataSpan({ key, functionName }) {
	if (!getActiveSpan()) return;
	const name = isString(functionName) && functionName || "useAsyncData";
	const client = getClient();
	const description = client && hasSpanStreamingEnabled(client) ? getUserKey(key) : void 0;
	return startInactiveSpan({
		name,
		attributes: {
			[BUGTRACK_OP]: FUNCTION,
			[BUGTRACK_ORIGIN]: "auto.function.nuxt.data",
			[CODE_FUNCTION_NAME]: name,
			...description && { [BUGTRACK_DESCRIPTION]: description }
		}
	});
}
function setDataResult(span, data) {
	if (!("error" in data)) return;
	const error = isObjectLike(data.error) ? data.error : {};
	const cause = isObjectLike(error.cause) ? error.cause : {};
	if (error.name === "AbortError" || cause.name === "AbortError") {
		span.setStatus({
			code: SPAN_STATUS_ERROR,
			message: "cancelled"
		});
		span.setAttribute(ERROR_TYPE, void 0);
		return;
	}
	span.setStatus(getSpanStatusFromHttpCode(Number(error.status ?? error.statusCode)));
}
/** Makes spans from the `nuxt.*` tracing channels. Nuxt publishes nothing when the `nuxt` channel group is off. */
const nuxtTracingChannelIntegration = defineIntegration(() => ({
	name: INTEGRATION_NAME,
	setupOnce() {
		if (!diagnosticsTracingChannel) return;
		bindTracingChannelToSpan(diagnosticsTracingChannel("nuxt.render"), startRenderSpan, { beforeSpanEnd: setRenderResult });
		bindTracingChannelToSpan(diagnosticsTracingChannel("nuxt.data"), startDataSpan, { beforeSpanEnd: setDataResult });
	}
}));
/** Adds the integration next to the defaults, so that an `integrations` function of the user can remove it. */
function withNuxtTracingChannelIntegration(userIntegrations) {
	return (defaultIntegrations) => {
		const integrations = [...defaultIntegrations, nuxtTracingChannelIntegration()];
		return typeof userIntegrations === "function" ? userIntegrations(integrations) : [...integrations, ...userIntegrations ?? []];
	};
}
export { nuxtTracingChannelIntegration, withNuxtTracingChannelIntegration };

//# sourceMappingURL=nuxtTracingChannelIntegration.js.map