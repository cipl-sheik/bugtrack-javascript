Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") {
		for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
			desc = __getOwnPropDesc(from, key);
			__defProp(to, key, {
				get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
				enumerable: !desc || desc.enumerable
			});
		}
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _opentelemetry_api = require("@opentelemetry/api");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
let node_events = require("node:events");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let node_http = require("node:http");
let url = require("url");
let fs = require("fs");
let module$1 = require("module");
let util = require("util");
let node_worker_threads = require("node:worker_threads");
let node_child_process = require("node:child_process");
let node_fs = require("node:fs");
let node_os = require("node:os");
let node_path = require("node:path");
let node_util = require("node:util");
let node_readline = require("node:readline");
let node_module = require("node:module");
let worker_threads = require("worker_threads");
let node_https = require("node:https");
let node_stream = require("node:stream");
let node_net = require("node:net");
let node_tls = require("node:tls");
let _bugtrack_opentelemetry = require("@bugtrack/opentelemetry");
let _bugtrack_server_runtime_injection_register = require("@bugtrack/server-runtime-injection/register");
let perf_hooks = require("perf_hooks");
node_http = __toESM(node_http);
fs = __toESM(fs);
module$1 = __toESM(module$1);
node_os = __toESM(node_os);
node_util = __toESM(node_util);
node_https = __toESM(node_https);
node_net = __toESM(node_net);
node_tls = __toESM(node_tls);
// src/debug-build.ts
/**
* This serves as a build time flag that will be true by default, but false in non-debug builds or if users replace `__BUGTRACK_DEBUG__` in their generated code.
*
* ATTENTION: This constant must never cross package boundaries (i.e. be exported) to guarantee that it can be used for tree shaking.
*/
const DEBUG_BUILD = typeof __BUGTRACK_DEBUG__ === "undefined" || __BUGTRACK_DEBUG__;
// src/integrations/http/httpServerIntegration.ts
const HTTP_SERVER_INSTRUMENTED_KEY = /* @__PURE__ */ (0, _opentelemetry_api.createContextKey)("bugtrack_http_server_instrumented");
const INTEGRATION_NAME$16 = "Http.Server";
/**
* Add a callback to the request object that will be called when the request is started.
* The callback will receive the next function to continue processing the request.
*/
function addStartSpanCallback(request, callback) {
	(0, _bugtrack_core.addNonEnumerableProperty)(request, "_startSpanCallback", new WeakRef(callback));
}
const _httpServerIntegration = ((options = {}) => {
	const _options = {
		sessions: options.sessions ?? true,
		sessionFlushingDelayMS: options.sessionFlushingDelayMS ?? 6e4,
		maxRequestBodySize: options.maxRequestBodySize,
		spans: false,
		ignoreRequestBody: options.ignoreRequestBody,
		/**
		* Hook called by core's `instrumentServer` to wrap the upstream
		* `emit('request')` call.
		*
		* We use it to extract OTel context from request headers and re-enter
		* the OTel context before the framework sees the request, so subsequent
		* spans (eg from `httpServerSpansIntegration`) attach to the right trace.
		*/
		wrapServerEmitRequest(request, response, normalizedRequest, next) {
			const client = (0, _bugtrack_core.getClient)();
			if (!client) return next();
			if (_opentelemetry_api.context.active().getValue(HTTP_SERVER_INSTRUMENTED_KEY)) return next();
			const ctx = _opentelemetry_api.propagation.extract(_opentelemetry_api.context.active(), normalizedRequest.headers).setValue(HTTP_SERVER_INSTRUMENTED_KEY, true);
			_opentelemetry_api.context.with(ctx, () => {
				client.emit("httpServerRequest", request, response, normalizedRequest);
				const callback = request._startSpanCallback?.deref();
				if (callback) callback(() => {
					next();
					return true;
				});
				else next();
			});
		}
	};
	return {
		name: INTEGRATION_NAME$16,
		setupOnce() {
			const { [_bugtrack_core_server.HTTP_ON_SERVER_REQUEST]: onHttpServerRequestStart, [_bugtrack_core_server.HTTP2_ON_SERVER_STREAM]: onHttp2ServerStreamStart } = (0, _bugtrack_core_server.getHttpServerSubscriptions)(_options);
			(0, _bugtrack_server_utils.subscribeDiagnosticsChannel)(_bugtrack_core_server.HTTP_ON_SERVER_REQUEST, onHttpServerRequestStart);
			(0, _bugtrack_server_utils.subscribeDiagnosticsChannel)(_bugtrack_core_server.HTTP2_ON_SERVER_STREAM, onHttp2ServerStreamStart);
		},
		afterAllSetup(client) {
			if (DEBUG_BUILD && client.getIntegrationByName("Http")) _bugtrack_core.debug.warn("It seems that you have manually added `httpServerIntegration` while `httpIntegration` is also present. Make sure to remove `httpServerIntegration` when adding `httpIntegration`.");
		}
	};
});
/**
* Keeps each incoming request to a `node:http` server (or the compat API of `node:http2`) in its own scope, and
* continues traces from incoming headers. `httpServerSpansIntegration` adds the spans.
*/
const httpServerIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(_httpServerIntegration);
// src/integrations/http/httpServerSpansIntegration.ts
const INTEGRATION_NAME$15 = "Http.ServerSpans";
const _httpServerSpansIntegration = ((options = {}) => {
	const ignoreStaticAssets = options.ignoreStaticAssets ?? true;
	const ignoreIncomingRequests = options.ignoreIncomingRequests;
	const ignoreStatusCodes = options.ignoreStatusCodes ?? _bugtrack_core_server.DEFAULT_IGNORE_STATUS_CODES;
	const { onSpanCreated, onSpanEnd } = options;
	return {
		name: INTEGRATION_NAME$15,
		setup(client) {
			if (typeof __BUGTRACK_TRACING__ !== "undefined" && !__BUGTRACK_TRACING__) return;
			client.on("httpServerRequest", (_request, _response, normalizedRequest) => {
				const request = _request;
				const response = _response;
				const startSpan = (next) => {
					if (shouldIgnoreSpansForIncomingRequest(request, {
						ignoreStaticAssets,
						ignoreIncomingRequests
					})) {
						DEBUG_BUILD && _bugtrack_core.debug.log(INTEGRATION_NAME$15, "Skipping span creation for incoming request", request.url);
						return next();
					}
					const fullUrl = normalizedRequest.url || request.url || "/";
					const urlObj = (0, _bugtrack_core.parseStringToURLObject)(fullUrl);
					const headers = request.headers;
					const userAgent = headers["user-agent"];
					const httpVersion = request.httpVersion;
					const hostname = (0, _bugtrack_core.getHostFromHeaders)(headers)?.replace(/^(.*)(:[0-9]{1,5})/, "$1") || "localhost";
					const scheme = fullUrl.startsWith("https") ? "https" : "http";
					const requestMethod = normalizedRequest.method || request.method?.toUpperCase();
					const method = requestMethod || "GET";
					const httpTargetWithoutQueryFragment = urlObj ? urlObj.pathname : (0, _bugtrack_core.stripUrlQueryAndFragment)(fullUrl);
					const bestEffortTransactionName = `${method} ${httpTargetWithoutQueryFragment}`;
					const query = (0, _bugtrack_core.getUrlQuery)(urlObj?.search);
					const fragment = (0, _bugtrack_core.getUrlFragment)(urlObj?.hash);
					return (0, _bugtrack_core.startSpanManual)({
						name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? requestMethod || _bugtrack_core.HTTP_SPAN_NAME_FALLBACK : bestEffortTransactionName,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_KIND]: "server",
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HTTP_SERVER,
							[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.http_server",
							[_bugtrack_conventions_attributes.BUGTRACK_HTTP_PREFETCH]: isKnownPrefetchRequest(request) || void 0,
							[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(fullUrl, client),
							[_bugtrack_conventions_attributes.URL_PATH]: urlObj?.pathname ?? httpTargetWithoutQueryFragment,
							[_bugtrack_conventions_attributes.URL_QUERY]: (0, _bugtrack_core.filterCollectedUrlQuery)(query, client),
							[_bugtrack_conventions_attributes.URL_FRAGMENT]: (0, _bugtrack_core.filterCollectedUrlFragment)(fragment, client),
							[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: normalizedRequest.method,
							[_bugtrack_conventions_attributes.USER_AGENT_ORIGINAL]: userAgent,
							[_bugtrack_conventions_attributes.URL_SCHEME]: scheme,
							[_bugtrack_conventions_attributes.SERVER_ADDRESS]: hostname,
							[_bugtrack_conventions_attributes.NETWORK_PROTOCOL_NAME]: "http",
							[_bugtrack_conventions_attributes.NETWORK_PROTOCOL_VERSION]: httpVersion,
							[_bugtrack_conventions_attributes.NETWORK_TRANSPORT]: httpVersion?.toUpperCase() === "QUIC" ? "udp" : "tcp",
							[_bugtrack_conventions_attributes.HTTP_REQUEST_BODY_SIZE]: (0, _bugtrack_core.getContentLengthFromHeaders)(request.headers),
							...(0, _bugtrack_core.httpHeadersToSpanAttributes)(normalizedRequest.headers || {}, client.getDataCollectionOptions())
						}
					}, (span) => {
						(0, _bugtrack_core.safeCallback)(DEBUG_BUILD ? "The `onSpanCreated` callback threw an error:" : "", () => onSpanCreated?.(span, request, response), () => void 0);
						const scope = (0, _bugtrack_core.getCurrentScope)();
						const isolationScope = (0, _bugtrack_core.getIsolationScope)();
						(0, _bugtrack_core.bindScopeToEmitter)(request, scope, isolationScope);
						(0, _bugtrack_core.bindScopeToEmitter)(response, scope, isolationScope);
						let isEnded = false;
						function endSpan(status) {
							if (isEnded) return;
							isEnded = true;
							const newAttributes = getIncomingRequestAttributesOnResponse(request, response, client.getDataCollectionOptions().userInfo);
							span.setAttributes(newAttributes);
							span.setStatus(status);
							if (onSpanEnd) (0, _bugtrack_core.safeCallback)(DEBUG_BUILD ? "The `onSpanEnd` callback threw an error:" : "", () => onSpanEnd(span, request, response), () => void 0);
							span.end();
						}
						response.on("close", () => {
							endSpan((0, _bugtrack_core.getSpanStatusFromHttpCode)(response.statusCode));
						});
						response.on(node_events.errorMonitor, () => {
							const httpStatus = (0, _bugtrack_core.getSpanStatusFromHttpCode)(response.statusCode);
							endSpan(httpStatus.code === _bugtrack_core.SPAN_STATUS_ERROR ? httpStatus : { code: _bugtrack_core.SPAN_STATUS_ERROR });
						});
						return next();
					});
				};
				addStartSpanCallback(request, startSpan);
			});
		},
		processEvent(event) {
			return (0, _bugtrack_core_server.processHttpServerTransactionEvent)(event, ignoreStatusCodes);
		},
		afterAllSetup(client) {
			if (!DEBUG_BUILD) return;
			if (client.getIntegrationByName("Http")) _bugtrack_core.debug.warn("It seems that you have manually added `httpServerSpansIntegration` while `httpIntegration` is also present. Make sure to remove `httpIntegration` when adding `httpServerSpansIntegration`.");
			if (!client.getIntegrationByName("Http.Server")) _bugtrack_core.debug.error("It seems that you have manually added `httpServerSpansIntegration` without adding `httpServerIntegration`. This is a requiement for spans to be created - please add the `httpServerIntegration` integration.");
		}
	};
});
/**
* This integration emits spans for incoming requests handled via the node `http` module.
* It requires the `httpServerIntegration` to be present.
*/
const httpServerSpansIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(_httpServerSpansIntegration);
function isKnownPrefetchRequest(req) {
	return req.headers["next-router-prefetch"] === "1";
}
/**
* Check if a request is for a common static asset that should be ignored by default.
*
* Only exported for tests.
*/
function isStaticAssetRequest(urlPath) {
	const path = (0, _bugtrack_core.stripUrlQueryAndFragment)(urlPath);
	if (path.match(/\.(ico|png|jpg|jpeg|gif|svg|css|js|woff|woff2|ttf|eot|webp|avif)$/)) return true;
	if (path.match(/^\/(robots\.txt|sitemap\.xml|manifest\.json|browserconfig\.xml)$/)) return true;
	return false;
}
function shouldIgnoreSpansForIncomingRequest(request, { ignoreStaticAssets, ignoreIncomingRequests }) {
	if ((0, _bugtrack_core.isTracingSuppressed)()) return true;
	const urlPath = request.url;
	const method = request.method?.toUpperCase();
	if (method === "OPTIONS" || method === "HEAD" || !urlPath) return true;
	if (ignoreStaticAssets && method === "GET" && isStaticAssetRequest(urlPath)) return true;
	if ((0, _bugtrack_core.safeCallback)(DEBUG_BUILD ? "The `ignoreIncomingRequests` callback threw an error, not ignoring the request:" : "", () => !!ignoreIncomingRequests?.(urlPath, request), () => false)) return true;
	return false;
}
function getIncomingRequestAttributesOnResponse(request, response, collectClientAddress) {
	const { socket } = request;
	const { statusCode } = response;
	const newAttributes = {
		[_bugtrack_conventions_attributes.HTTP_RESPONSE_STATUS_CODE]: statusCode,
		[_bugtrack_conventions_attributes.HTTP_RESPONSE_STATUS_TEXT]: request.httpVersion === "2.0" ? void 0 : response.statusMessage?.toUpperCase()
	};
	const forwardedAddress = (0, _bugtrack_core_server.getClientIPAddress)(request.headers);
	if (collectClientAddress) newAttributes[_bugtrack_conventions_attributes.CLIENT_ADDRESS] = forwardedAddress || socket?.remoteAddress;
	if (socket) {
		const { localAddress, localPort, remoteAddress, remotePort } = socket;
		newAttributes[_bugtrack_conventions_attributes.SERVER_PORT] = localPort;
		newAttributes[_bugtrack_conventions_attributes.NETWORK_LOCAL_ADDRESS] = localAddress;
		newAttributes[_bugtrack_conventions_attributes.NETWORK_LOCAL_PORT] = localPort;
		newAttributes[_bugtrack_conventions_attributes.CLIENT_PORT] = forwardedAddress ? void 0 : remotePort;
		newAttributes[_bugtrack_conventions_attributes.NETWORK_PEER_ADDRESS] = collectClientAddress ? remoteAddress : void 0;
		newAttributes[_bugtrack_conventions_attributes.NETWORK_PEER_PORT] = remotePort;
	}
	return newAttributes;
}
// src/nodeVersion.ts
const NODE_VERSION = /* @__PURE__ */ (() => (0, _bugtrack_core.parseSemver)(process.versions.node))();
// src/integrations/http/BugTrackHttpInstrumentation.ts
const FULLY_SUPPORTS_HTTP_DIAGNOSTICS_CHANNEL = /* @__PURE__ */ (() => NODE_VERSION.major === 22 && NODE_VERSION.minor >= 12 || NODE_VERSION.major === 23 && NODE_VERSION.minor >= 2 || NODE_VERSION.major >= 24)();
/**
* This instruments the http modules for outgoing requests.
* It uses the diagnostics channel if available, otherwise it falls back to monkey-patching.
*
* The instrumentation will start spans, create breadcrumbs, and propagate trace headers in outgoing requests (depending on the settings).
*/
function instrumentHttpOutgoingRequests(instrumentationOptions = {}) {
	const { outgoingRequestApplyCustomAttributes: applyCustomAttributesOnSpan, ...options } = instrumentationOptions;
	const patchOptions = {
		applyCustomAttributesOnSpan,
		...options,
		tracePropagation: options.tracePropagation ?? true,
		spans: options.spans ?? true,
		ignoreOutgoingRequests(url, request) {
			return (0, _bugtrack_core.isTracingSuppressed)() || !!options.ignoreOutgoingRequests?.(url, (0, _bugtrack_core_server.getRequestOptions)(request));
		},
		outgoingRequestHook(span, request) {
			options.outgoingRequestHook?.(span, request);
			const originalOnce = request.once;
			request.once = new Proxy(originalOnce, { apply(target, thisArg, args) {
				const [event] = args;
				if (event !== "response") return target.apply(thisArg, args);
				const parentContext = _opentelemetry_api.context.active();
				const requestContext = _opentelemetry_api.trace.setSpan(parentContext, span);
				return _opentelemetry_api.context.with(requestContext, () => {
					return target.apply(thisArg, args);
				});
			} });
		},
		outgoingResponseHook(span, response) {
			options.outgoingResponseHook?.(span, response);
		},
		errorMonitor: node_events.errorMonitor,
		http: node_http
	};
	if (FULLY_SUPPORTS_HTTP_DIAGNOSTICS_CHANNEL) instrumentHttpOutgoingRequestsViaChannel(patchOptions);
	else instrumentHttpOutgoingRequestsViaMonkeyPatching(patchOptions);
}
function instrumentHttpOutgoingRequestsViaChannel(options) {
	const { [_bugtrack_core_server.HTTP_ON_CLIENT_REQUEST]: onHttpClientRequestCreated } = (0, _bugtrack_core_server.getHttpClientSubscriptions)(options);
	(0, _bugtrack_server_utils.subscribeDiagnosticsChannel)(_bugtrack_core_server.HTTP_ON_CLIENT_REQUEST, onHttpClientRequestCreated);
}
/**
* Instrument outgoing HTTP(S) requests by old-school monkey-patching the `http` module.
* This is the fallback for runtimes that do not fully support the `node:http` client diagnostics channel
* (Node < 22.12).
*/
function instrumentHttpOutgoingRequestsViaMonkeyPatching(options) {
	(0, _bugtrack_core_server.patchHttpModuleClient)(node_http, options);
}
// src/integrations/http/index.ts
const INTEGRATION_NAME$14 = "Http";
/**
* Traces incoming and outgoing HTTP requests made with `node:http` and `node:https`, records breadcrumbs for
* outgoing requests, and keeps each incoming request in its own scope.
*
* This is central to using the SDK on the server: without it, request context isolation does not work as expected,
* and data from concurrent requests can end up on the wrong events.
*/
const httpIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((options = {}) => {
	const spans = options.spans ?? true;
	const enableServerSpans = spans && !options.disableIncomingRequestSpans;
	const server = httpServerIntegration(options);
	const serverSpans = httpServerSpansIntegration(options);
	const serverRequestOptions = {
		spans: enableServerSpans ? void 0 : false,
		sessions: options.sessions,
		sessionFlushingDelayMS: options.sessionFlushingDelayMS,
		maxRequestBodySize: options.maxRequestBodySize,
		ignoreRequestBody: options.ignoreRequestBody,
		ignoreIncomingRequests: options.ignoreIncomingRequests,
		ignoreStaticAssets: options.ignoreStaticAssets,
		onSpanCreated: options.onSpanCreated,
		onSpanEnd: options.onSpanEnd
	};
	return {
		name: INTEGRATION_NAME$14,
		serverRequestOptions,
		setup(client) {
			const clientOptions = client.getOptions();
			if (enableServerSpans && (0, _bugtrack_core.hasSpansEnabled)(clientOptions)) serverSpans.setup(client);
		},
		setupOnce() {
			server.setupOnce();
			instrumentHttpOutgoingRequests({
				breadcrumbs: options.breadcrumbs,
				spans,
				tracePropagation: options.tracePropagation ?? true,
				ignoreOutgoingRequests: options.ignoreOutgoingRequests,
				outgoingRequestHook: (span, request) => {
					const url = (0, _bugtrack_core_server.getRequestUrlFromClientRequest)(request);
					if (url.startsWith("data:")) {
						const sanitizedUrl = (0, _bugtrack_core.stripDataUrlContent)(url);
						const client = (0, _bugtrack_core.getClient)();
						if (!client || !(0, _bugtrack_core.hasSpanStreamingEnabled)(client)) span.updateName(`${request.method || "GET"} ${sanitizedUrl}`);
						span.setAttributes({ [_bugtrack_conventions_attributes.URL_FULL]: sanitizedUrl });
					}
					options.outgoingRequestHook?.(span, request);
				},
				outgoingResponseHook: options.outgoingResponseHook,
				outgoingRequestApplyCustomAttributes: options.outgoingRequestApplyCustomAttributes
			});
		},
		processEvent(event) {
			return serverSpans.processEvent(event);
		}
	};
});
// src/integrations/awsLambdaWeb.ts
const INTEGRATION_NAME$13 = "AwsLambdaWeb";
let requestHandled = false;
const _awsLambdaWebIntegration = (() => {
	if (!process.env.AWS_LAMBDA_HTTP_ENDPOINT) return { name: INTEGRATION_NAME$13 };
	const memory = Number(process.env.AWS_LAMBDA_FUNCTION_MEMORY_SIZE) * 1024 * 1024;
	const lambdaContext = {
		memory_size: Number.isFinite(memory) && memory > 0 ? memory : void 0,
		initialization_type: process.env.AWS_LAMBDA_INITIALIZATION_TYPE
	};
	const environmentAttributes = {
		[_bugtrack_conventions_attributes.FAAS_MAX_MEMORY]: lambdaContext.memory_size,
		[_bugtrack_conventions_attributes.AWS_LAMBDA_INITIALIZATION_TYPE]: lambdaContext.initialization_type
	};
	return {
		name: INTEGRATION_NAME$13,
		setup(client) {
			client.on("httpServerRequest", (_request, _response, request) => {
				const coldStart = !requestHandled;
				requestHandled = true;
				const requestId = request.headers?.["lambda-web-request-id"];
				const endpointName = request.headers?.["lambda-web-endpoint-name"];
				const scope = (0, _bugtrack_core.getIsolationScope)();
				scope.setContext("aws.lambda", {
					...scope.getScopeData().contexts["aws.lambda"],
					cold_start: coldStart,
					aws_request_id: typeof requestId === "string" ? requestId : void 0,
					endpoint_name: typeof endpointName === "string" ? endpointName : void 0
				});
			});
		},
		processEvent(event) {
			event.contexts = {
				...event.contexts,
				"aws.lambda": {
					...lambdaContext,
					...event.contexts?.["aws.lambda"]
				}
			};
			return event;
		},
		processSegmentSpan(span) {
			const requestContext = (0, _bugtrack_core.getIsolationScope)().getScopeData().contexts["aws.lambda"];
			const attributes = { ...environmentAttributes };
			if (typeof requestContext?.cold_start === "boolean") attributes[_bugtrack_conventions_attributes.FAAS_COLDSTART] = requestContext.cold_start;
			if (typeof requestContext?.aws_request_id === "string") attributes[_bugtrack_conventions_attributes.FAAS_INVOCATION_ID] = requestContext.aws_request_id;
			if (typeof requestContext?.endpoint_name === "string") attributes[_bugtrack_conventions_attributes.AWS_LAMBDA_WEB_ENDPOINT_NAME] = requestContext.endpoint_name;
			(0, _bugtrack_core.safeSetSpanJSONAttributes)(span, attributes);
		}
	};
});
/** Enrich AWS Lambda Web Function spans and error contexts with platform metadata. */
const awsLambdaWebIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(_awsLambdaWebIntegration);
// src/utils/outgoingFetchRequest.ts
const BUGTRACK_TRACE_HEADER = "bugtrack-trace";
const BUGTRACK_BAGGAGE_HEADER = "baggage";
const W3C_TRACEPARENT_HEADER = "traceparent";
/**
* Add trace propagation headers to an outgoing fetch/undici request.
*
* Checks if the request URL matches trace propagation targets,
* then injects bugtrack-trace, traceparent, and baggage headers.
*
* When a `span` is passed (the outgoing `http.client` span), its trace data is propagated so downstream
* services are parented to that span. Without a span, the active scope's trace data is used.
*
* Existing trace headers (e.g. set manually by the user via `getTraceData()`) always take precedence and
* are de-duplicated rather than overwritten, so we never emit two `bugtrack-trace`/`baggage` entries.
*/
function addTracePropagationHeadersToFetchRequest(request, propagationDecisionMap, span) {
	const url = getAbsoluteUrl$1(request.origin, request.path);
	const { tracePropagationTargets, propagateTraceparent } = (0, _bugtrack_core.getClient)()?.getOptions() || {};
	if (!(0, _bugtrack_core.shouldPropagateTraceForUrl)(url, tracePropagationTargets, propagationDecisionMap)) return;
	const spanForTraceHeaders = span && (0, _bugtrack_core.spanIsIgnored)(span) && (0, _bugtrack_core.getActiveSpan)() ? void 0 : span;
	const addedHeaders = spanForTraceHeaders ? (0, _bugtrack_core.withActiveSpan)(spanForTraceHeaders, () => (0, _bugtrack_core.getTraceData)({ propagateTraceparent })) : (0, _bugtrack_core.getTraceData)({ propagateTraceparent });
	if (!addedHeaders) return;
	const { "bugtrack-trace": bugtrackTrace, baggage, traceparent } = addedHeaders;
	const requestHeaders = Array.isArray(request.headers) ? normalizeUndiciHeaderPairs(request.headers) : stringToArrayHeaders(request.headers);
	_deduplicateArrayHeader(requestHeaders, BUGTRACK_TRACE_HEADER);
	_deduplicateArrayHeader(requestHeaders, BUGTRACK_BAGGAGE_HEADER);
	if (propagateTraceparent) _deduplicateArrayHeader(requestHeaders, W3C_TRACEPARENT_HEADER);
	if (!(_findExistingHeaderIndex(requestHeaders, BUGTRACK_TRACE_HEADER) !== -1)) {
		if (bugtrackTrace) requestHeaders.push(BUGTRACK_TRACE_HEADER, bugtrackTrace);
		if (traceparent && _findExistingHeaderIndex(requestHeaders, "traceparent") === -1) requestHeaders.push("traceparent", traceparent);
		const existingBaggageIndex = _findExistingHeaderIndex(requestHeaders, BUGTRACK_BAGGAGE_HEADER);
		if (baggage && existingBaggageIndex === -1) requestHeaders.push(BUGTRACK_BAGGAGE_HEADER, baggage);
		else if (baggage) {
			const existingBaggageValue = requestHeaders[existingBaggageIndex + 1];
			const merged = (0, _bugtrack_core.mergeBaggageHeaders)(existingBaggageValue, baggage);
			if (merged) requestHeaders[existingBaggageIndex + 1] = merged;
		}
	}
	if (Array.isArray(request.headers)) request.headers.splice(0, request.headers.length, ...requestHeaders);
	else request.headers = arrayToStringHeaders(requestHeaders);
}
/**
* Convert undici’s header array into `[name, value, name, value, ...]` where every value is a string.
*
* Undici v6 uses this shape: `[k1, v1, k2, v2, ...]`. Types allow each `v` to be `string | string[]` when
* that header has multiple values. BugTrack’s dedupe/merge helpers expect one string per value slot, so
* multi-value arrays are joined with `', '`. Missing value slots become `''`.
*/
function normalizeUndiciHeaderPairs(headers) {
	const out = [];
	for (let i = 0; i < headers.length; i++) {
		const entry = headers[i];
		if (i % 2 === 0) out.push(typeof entry === "string" ? entry : String(entry));
		else out.push(Array.isArray(entry) ? entry.join(", ") : entry ?? "");
	}
	return out;
}
function stringToArrayHeaders(requestHeaders) {
	const headersArray = requestHeaders.split("\r\n");
	const headers = [];
	for (const header of headersArray) try {
		const colonIndex = header.indexOf(":");
		if (colonIndex === -1) continue;
		const key = header.slice(0, colonIndex).trim();
		const value = header.slice(colonIndex + 1).trim();
		if (key) headers.push(key, value);
	} catch {
		_bugtrack_core.debug.warn(`Failed to convert string request header to array header: ${header}`);
	}
	return headers;
}
function arrayToStringHeaders(headers) {
	const headerPairs = [];
	for (let i = 0; i < headers.length; i += 2) {
		const key = headers[i];
		const value = headers[i + 1];
		if (!key || value == null) continue;
		headerPairs.push(`${key}: ${value}`);
	}
	if (!headerPairs.length) return "";
	return headerPairs.join("\r\n").concat("\r\n");
}
/**
* For a given header name, if there are multiple entries in the [key, value, key, value, ...] array,
* keep the first entry and remove the rest.
* For baggage, values are merged to preserve all entries but to dedupe bugtrack- values, and always
* keep the first occurrence of them
*/
function _deduplicateArrayHeader(headers, headerName) {
	let firstIndex = -1;
	for (let i = 0; i < headers.length; i += 2) {
		if (headers[i] !== headerName) continue;
		if (firstIndex === -1) {
			firstIndex = i;
			continue;
		}
		const firstHeaderValue = headers[firstIndex + 1];
		if (headerName === BUGTRACK_BAGGAGE_HEADER && firstHeaderValue) {
			const merged = (0, _bugtrack_core.mergeBaggageHeaders)(headers[i + 1], firstHeaderValue);
			if (merged) headers[firstIndex + 1] = merged;
		}
		headers.splice(i, 2);
		i -= 2;
	}
}
/**
* Find the index of an existing header in an array of headers.
* Only take even indices, because headers are in format [key_0, value_0, key_1, value_1, ...]
* otherwise we could match a header _value_ with @param name
*/
function _findExistingHeaderIndex(headers, name) {
	return headers.findIndex((header, i) => i % 2 === 0 && header === name);
}
/** Add a breadcrumb for an outgoing fetch/undici request. */
function addFetchRequestBreadcrumb(request, response) {
	const data = getBreadcrumbData(request);
	const statusCode = response.statusCode;
	const level = (0, _bugtrack_core.getBreadcrumbLogLevelFromHttpStatusCode)(statusCode);
	(0, _bugtrack_core.addBreadcrumb)({
		category: "http",
		data: {
			status_code: statusCode,
			...data
		},
		type: "http",
		level
	}, {
		event: "response",
		request,
		response
	});
}
function getBreadcrumbData(request) {
	try {
		const parsedUrl = (0, _bugtrack_core.parseStringToURLObject)(getAbsoluteUrl$1(request.origin, request.path));
		if (!parsedUrl) return {};
		return {
			url: (0, _bugtrack_core.getSanitizedUrlStringFromUrlObject)(parsedUrl),
			[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: request.method || "GET",
			[_bugtrack_conventions_attributes.URL_QUERY]: (0, _bugtrack_core.filterCollectedUrlQuery)((0, _bugtrack_core.getUrlQuery)(parsedUrl.search)),
			[_bugtrack_conventions_attributes.URL_FRAGMENT]: (0, _bugtrack_core.filterCollectedUrlFragment)((0, _bugtrack_core.getUrlFragment)(parsedUrl.hash))
		};
	} catch {
		return {};
	}
}
/** Get the absolute URL from an origin and path. */
function getAbsoluteUrl$1(origin, path = "/") {
	try {
		return new URL(path, origin).toString();
	} catch {
		const url = `${origin}`;
		if (url.endsWith("/") && path.startsWith("/")) return `${url}${path.slice(1)}`;
		if (!url.endsWith("/") && !path.startsWith("/")) return `${url}/${path}`;
		return `${url}${path}`;
	}
}
// src/integrations/node-fetch/undici-instrumentation.ts
const ATTR_HTTP_REQUEST_METHOD_ORIGINAL = "http.request.method_original";
let _isInstrumented = false;
const spanFromReq = /* @__PURE__ */ new WeakMap();
const ignoreRequestMap = /* @__PURE__ */ new WeakMap();
const propagationDecisionMap = /* @__PURE__ */ new _bugtrack_core.LRUMap(100);
/**
* Instrument outgoing HTTP requests made through `undici` or the global `fetch` API: emit `http.client`
* spans, record breadcrumbs, and propagate traces into the outgoing request headers.
*
* Span creation is gated by the `spans` option (defaults to `true`). When spans are disabled, breadcrumbs
* are still recorded and trace propagation headers are still injected (gated by `tracePropagation`).
*
* undici reports its request lifecycle via `diagnostics_channel`, so rather than patching any module we
* subscribe to those channels directly. This is idempotent — subsequent calls are no-ops once the
* channels have been subscribed to, and the config of the first call wins.
*
* A combination of https://github.com/elastic/apm-agent-nodejs and
* https://github.com/gadget-inc/opentelemetry-instrumentations/blob/main/packages/opentelemetry-instrumentation-undici/src/index.ts
*/
function instrumentUndici(config = {}) {
	if (_isInstrumented) return;
	_isInstrumented = true;
	subscribeToChannel("undici:request:create", (message) => onRequestCreated(config, message));
	subscribeToChannel("undici:client:sendHeaders", (message) => onRequestHeaders(config, message));
	subscribeToChannel("undici:request:headers", (message) => onResponseHeaders(config, message));
	subscribeToChannel("undici:request:trailers", (message) => onDone(message));
	subscribeToChannel("undici:request:error", (message) => onError(message));
}
function subscribeToChannel(diagnosticChannel, onMessage) {
	(0, _bugtrack_server_utils.subscribeDiagnosticsChannel)(diagnosticChannel, onMessage);
}
function parseRequestHeaders(request) {
	const result = /* @__PURE__ */ new Map();
	if (Array.isArray(request.headers)) for (let i = 0; i < request.headers.length; i += 2) {
		const key = request.headers[i];
		const value = request.headers[i + 1];
		if (typeof key === "string" && value !== void 0) result.set(key.toLowerCase(), value);
	}
	else if (typeof request.headers === "string") {
		const headers = request.headers.split("\r\n");
		for (const line of headers) {
			if (!line) continue;
			const colonIndex = line.indexOf(":");
			if (colonIndex === -1) continue;
			const key = line.substring(0, colonIndex).toLowerCase();
			const value = line.substring(colonIndex + 1).trim();
			const allValues = result.get(key);
			if (allValues && Array.isArray(allValues)) allValues.push(value);
			else if (allValues) result.set(key, [allValues, value]);
			else result.set(key, value);
		}
	}
	return result;
}
function onRequestCreated(config, { request }) {
	const url$1 = getAbsoluteUrl(request.origin, request.path);
	const isIgnored = (0, _bugtrack_core.isBugTrackRequestUrl)(url$1, (0, _bugtrack_core.getClient)()) || (0, _bugtrack_core.safeCallback)(DEBUG_BUILD ? "The `ignoreOutgoingRequests` callback threw an error, not ignoring the request:" : "", () => !!config.ignoreOutgoingRequests?.(url$1), () => false);
	const ignoreForBreadcrumbs = (0, _bugtrack_core.isTracingSuppressed)() || isIgnored;
	ignoreRequestMap.set(request, ignoreForBreadcrumbs);
	if (!config.spans) {
		if (config.tracePropagation !== false && !ignoreForBreadcrumbs) addTracePropagationHeadersToFetchRequest(request, propagationDecisionMap);
		return;
	}
	if (request.method === "CONNECT" || isIgnored) return;
	let requestUrl;
	try {
		requestUrl = new url.URL(request.path, request.origin);
	} catch (err) {
		DEBUG_BUILD && _bugtrack_core.debug.warn("could not determine url.full:", err);
		return;
	}
	const urlScheme = requestUrl.protocol.replace(":", "");
	const requestMethod = getRequestMethod(request.method);
	const attributes = {
		[_bugtrack_conventions_attributes.BUGTRACK_KIND]: "client",
		[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HTTP_CLIENT,
		[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: requestMethod,
		[ATTR_HTTP_REQUEST_METHOD_ORIGINAL]: request.method,
		[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(requestUrl.toString()),
		[_bugtrack_conventions_attributes.URL_DOMAIN]: requestUrl.hostname || void 0,
		[_bugtrack_conventions_attributes.URL_PATH]: requestUrl.pathname,
		[_bugtrack_conventions_attributes.URL_QUERY]: (0, _bugtrack_core.filterCollectedUrlQuery)((0, _bugtrack_core.getUrlQuery)(requestUrl.search)),
		[_bugtrack_conventions_attributes.URL_FRAGMENT]: (0, _bugtrack_core.filterCollectedUrlFragment)((0, _bugtrack_core.getUrlFragment)(requestUrl.hash)),
		[_bugtrack_conventions_attributes.URL_SCHEME]: urlScheme,
		[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.node_fetch"
	};
	if (url$1.startsWith("data:")) {
		const sanitizedUrl = (0, _bugtrack_core.stripDataUrlContent)(url$1);
		attributes[_bugtrack_conventions_attributes.URL_FULL] = sanitizedUrl;
		attributes[_bugtrack_core.SEMANTIC_ATTRIBUTE_BUGTRACK_CUSTOM_SPAN_NAME] = `${request.method || "GET"} ${sanitizedUrl}`;
	}
	const schemePorts = {
		https: "443",
		http: "80"
	};
	const serverAddress = requestUrl.hostname;
	const serverPort = requestUrl.port || schemePorts[urlScheme];
	attributes[_bugtrack_conventions_attributes.SERVER_ADDRESS] = serverAddress;
	if (serverPort && !isNaN(Number(serverPort))) attributes[_bugtrack_conventions_attributes.SERVER_PORT] = Number(serverPort);
	const userAgentValues = parseRequestHeaders(request).get("user-agent");
	if (userAgentValues) {
		const userAgent = Array.isArray(userAgentValues) ? userAgentValues[userAgentValues.length - 1] : userAgentValues;
		attributes[_bugtrack_conventions_attributes.USER_AGENT_ORIGINAL] = userAgent;
	}
	const isDataUrl = url$1.startsWith("data:");
	const client = (0, _bugtrack_core.getClient)();
	let spanName;
	if (requestMethod === "_OTHER") spanName = _bugtrack_core.HTTP_SPAN_NAME_FALLBACK;
	else if (!!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client)) spanName = requestUrl.hostname ? `${requestMethod} ${requestUrl.hostname}` : requestMethod;
	else if (isDataUrl) spanName = `${request.method || "GET"} ${(0, _bugtrack_core.stripDataUrlContent)(url$1)}`;
	else spanName = `${requestMethod} ${(0, _bugtrack_core.getSanitizedUrlStringFromUrlObject)(requestUrl)}`;
	const span = (0, _bugtrack_core.startInactiveSpan)({
		name: spanName,
		attributes,
		onlyIfParent: !client || !(0, _bugtrack_core.hasSpanStreamingEnabled)(client)
	});
	(0, _bugtrack_core.safeCallback)(DEBUG_BUILD ? "The `requestHook` callback threw an error:" : "", () => config.requestHook?.(span, request), () => void 0);
	addTracePropagationHeadersToFetchRequest(request, propagationDecisionMap, span);
	spanFromReq.set(request, span);
}
function onRequestHeaders(config, { request, socket }) {
	const span = spanFromReq.get(request);
	if (!span) return;
	const { remoteAddress, remotePort } = socket;
	const spanAttributes = {
		[_bugtrack_conventions_attributes.NETWORK_PEER_ADDRESS]: remoteAddress,
		[_bugtrack_conventions_attributes.NETWORK_PEER_PORT]: remotePort
	};
	const client = (0, _bugtrack_core.getClient)();
	if (config.headersToSpanAttributes?.requestHeaders && client) {
		const headersToAttribs = new Set(config.headersToSpanAttributes.requestHeaders.map((n) => n.toLowerCase()));
		const headersMap = parseRequestHeaders(request);
		const allowlisted = {};
		for (const [name, value] of headersMap.entries()) if (headersToAttribs.has(name)) allowlisted[name] = value;
		Object.assign(spanAttributes, (0, _bugtrack_core.httpHeadersToSpanAttributes)(allowlisted, client.getDataCollectionOptions()));
	}
	span.setAttributes(spanAttributes);
}
function onResponseHeaders(config, { request, response }) {
	if (config.breadcrumbs !== false && !ignoreRequestMap.get(request)) addFetchRequestBreadcrumb(request, response);
	const span = spanFromReq.get(request);
	if (!span) return;
	const spanAttributes = { [_bugtrack_conventions_attributes.HTTP_RESPONSE_STATUS_CODE]: response.statusCode };
	(0, _bugtrack_core.safeCallback)(DEBUG_BUILD ? "The `responseHook` callback threw an error:" : "", () => config.responseHook?.(span, {
		request,
		response
	}), () => void 0);
	const client = (0, _bugtrack_core.getClient)();
	if (config.headersToSpanAttributes?.responseHeaders && client) {
		const headersToAttribs = /* @__PURE__ */ new Set();
		config.headersToSpanAttributes?.responseHeaders.forEach((name) => headersToAttribs.add(name.toLowerCase()));
		const allowlisted = {};
		for (let idx = 0; idx < response.headers.length; idx = idx + 2) {
			const nameBuf = response.headers[idx];
			const valueBuf = response.headers[idx + 1];
			if (nameBuf === void 0 || valueBuf === void 0) continue;
			const name = nameBuf.toString().toLowerCase();
			if (headersToAttribs.has(name)) (allowlisted[name] ?? (allowlisted[name] = [])).push(valueBuf.toString());
		}
		Object.assign(spanAttributes, (0, _bugtrack_core.httpHeadersToSpanAttributes)(allowlisted, client.getDataCollectionOptions(), "response"));
	}
	span.setAttributes(spanAttributes);
	if (response.statusCode >= 400) span.setStatus((0, _bugtrack_core.getSpanStatusFromHttpCode)(response.statusCode));
}
function onDone({ request }) {
	const span = spanFromReq.get(request);
	if (!span) return;
	span.end();
	spanFromReq.delete(request);
}
function onError({ request, error }) {
	const span = spanFromReq.get(request);
	if (!span) return;
	if (error.name === "AbortError" || typeof DOMException !== "undefined" && error instanceof DOMException && error.code === DOMException.ABORT_ERR) {
		span.end();
		spanFromReq.delete(request);
		return;
	}
	span.setStatus({
		code: _bugtrack_core.SPAN_STATUS_ERROR,
		message: error.message
	});
	span.end();
	spanFromReq.delete(request);
}
function getRequestMethod(original) {
	if (original.toUpperCase() in {
		CONNECT: true,
		OPTIONS: true,
		HEAD: true,
		GET: true,
		POST: true,
		PUT: true,
		PATCH: true,
		DELETE: true,
		TRACE: true,
		QUERY: true
	}) return original.toUpperCase();
	return "_OTHER";
}
function getAbsoluteUrl(origin, path = "/") {
	const url = `${origin}`;
	if (url.endsWith("/") && path.startsWith("/")) return `${url}${path.slice(1)}`;
	if (!url.endsWith("/") && !path.startsWith("/")) return `${url}/${path}`;
	return `${url}${path}`;
}
// src/integrations/node-fetch/index.ts
const _nativeNodeFetchIntegration = ((options = {}) => {
	return {
		name: "NodeFetch",
		setupOnce() {
			const clientOptions = (0, _bugtrack_core.getClient)()?.getOptions();
			instrumentUndici({
				...options,
				spans: _shouldInstrumentSpans(options, clientOptions)
			});
		}
	};
});
/**
* Instrument outgoing fetch requests made through the native node `fetch` API.
* This emits (depending on the integration options) spans and breadcrumbs, as well as injecting trace propagation headers into the request.
*/
const nativeNodeFetchIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(_nativeNodeFetchIntegration);
function _shouldInstrumentSpans(options, clientOptions = {}) {
	return options.spans ?? (0, _bugtrack_core.hasSpansEnabled)(clientOptions);
}
// src/integrations/fs/vendored/constants.ts
const PROMISE_FUNCTIONS = [
	"access",
	"appendFile",
	"chmod",
	"chown",
	"copyFile",
	"cp",
	"lchown",
	"link",
	"lstat",
	"lutimes",
	"mkdir",
	"mkdtemp",
	"open",
	"opendir",
	"readdir",
	"readFile",
	"readlink",
	"realpath",
	"rename",
	"rm",
	"rmdir",
	"stat",
	"symlink",
	"truncate",
	"unlink",
	"utimes",
	"writeFile"
];
const CALLBACK_FUNCTIONS = [
	"access",
	"appendFile",
	"chmod",
	"chown",
	"copyFile",
	"cp",
	"exists",
	"lchown",
	"link",
	"lstat",
	"lutimes",
	"mkdir",
	"mkdtemp",
	"open",
	"opendir",
	"readdir",
	"readFile",
	"readlink",
	"realpath",
	"realpath.native",
	"rename",
	"rm",
	"rmdir",
	"stat",
	"symlink",
	"truncate",
	"unlink",
	"utimes",
	"writeFile"
];
const SYNC_FUNCTIONS = [
	"accessSync",
	"appendFileSync",
	"chmodSync",
	"chownSync",
	"copyFileSync",
	"cpSync",
	"existsSync",
	"lchownSync",
	"linkSync",
	"lstatSync",
	"lutimesSync",
	"mkdirSync",
	"mkdtempSync",
	"opendirSync",
	"openSync",
	"readdirSync",
	"readFileSync",
	"readlinkSync",
	"realpathSync",
	"realpathSync.native",
	"renameSync",
	"rmdirSync",
	"rmSync",
	"statSync",
	"symlinkSync",
	"truncateSync",
	"unlinkSync",
	"utimesSync",
	"writeFileSync"
];
// src/integrations/fs/vendored/utils.ts
function splitTwoLevels(functionName) {
	const memberParts = functionName.split(".");
	if (memberParts.length > 1) {
		if (memberParts.length !== 2) throw Error(`Invalid member function name ${functionName}`);
		return memberParts;
	} else return [functionName];
}
function indexFs(fs, member) {
	if (!member) throw new Error(JSON.stringify({ member }));
	const [functionName1, functionName2] = splitTwoLevels(member);
	if (functionName2) return {
		objectToPatch: fs[functionName1],
		functionNameToPatch: functionName2
	};
	else return {
		objectToPatch: fs,
		functionNameToPatch: functionName1
	};
}
// src/integrations/fs/vendored/instrumentation.ts
const moduleExports = module$1;
const syncBuiltinESMExports = /* @__PURE__ */ (() => moduleExports.default?.syncBuiltinESMExports ?? moduleExports.syncBuiltinESMExports)();
const SPAN_ORIGIN = "auto.file.fs";
const SPAN_OP = _bugtrack_conventions_op.FILE;
const FS_OPERATIONS_WITH_OLD_PATH_NEW_PATH = ["rename", "renameSync"];
const FS_OPERATIONS_WITH_SRC_DEST = [
	"copyFile",
	"cp",
	"copyFileSync",
	"cpSync"
];
const FS_OPERATIONS_WITH_EXISTING_PATH_NEW_PATH = ["link", "linkSync"];
const FS_OPERATIONS_WITH_PREFIX = ["mkdtemp", "mkdtempSync"];
const FS_OPERATIONS_WITH_TARGET_PATH = ["symlink", "symlinkSync"];
const FS_OPERATIONS_WITH_PATH_ARG = [
	"access",
	"appendFile",
	"chmod",
	"chown",
	"exists",
	"mkdir",
	"lchown",
	"lstat",
	"lutimes",
	"open",
	"opendir",
	"readdir",
	"readFile",
	"readlink",
	"realpath",
	"realpath.native",
	"rm",
	"rmdir",
	"stat",
	"truncate",
	"unlink",
	"utimes",
	"writeFile",
	"accessSync",
	"appendFileSync",
	"chmodSync",
	"chownSync",
	"existsSync",
	"lchownSync",
	"lstatSync",
	"lutimesSync",
	"opendirSync",
	"mkdirSync",
	"openSync",
	"readdirSync",
	"readFileSync",
	"readlinkSync",
	"realpathSync",
	"realpathSync.native",
	"rmdirSync",
	"rmSync",
	"statSync",
	"truncateSync",
	"unlinkSync",
	"utimesSync",
	"writeFileSync"
];
/**
* Builds the span attributes for a given `fs` operation, optionally including the file path arguments.
*/
function getSpanAttributes(functionName, args, config) {
	const attributes = {
		[_bugtrack_conventions_attributes.BUGTRACK_OP]: SPAN_OP,
		[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: SPAN_ORIGIN
	};
	if (!config.recordFilePaths) return attributes;
	if (typeof args[0] === "string" && FS_OPERATIONS_WITH_PATH_ARG.includes(functionName)) attributes["path_argument"] = args[0];
	else if (typeof args[0] === "string" && typeof args[1] === "string") {
		if (FS_OPERATIONS_WITH_TARGET_PATH.includes(functionName)) {
			attributes["target_argument"] = args[0];
			attributes["path_argument"] = args[1];
		} else if (FS_OPERATIONS_WITH_EXISTING_PATH_NEW_PATH.includes(functionName)) {
			attributes["existing_path_argument"] = args[0];
			attributes["new_path_argument"] = args[1];
		} else if (FS_OPERATIONS_WITH_SRC_DEST.includes(functionName)) {
			attributes["src_argument"] = args[0];
			attributes["dest_argument"] = args[1];
		} else if (FS_OPERATIONS_WITH_OLD_PATH_NEW_PATH.includes(functionName)) {
			attributes["old_path_argument"] = args[0];
			attributes["new_path_argument"] = args[1];
		}
	} else if (typeof args[0] === "string" && FS_OPERATIONS_WITH_PREFIX.includes(functionName)) attributes["prefix_argument"] = args[0];
	return attributes;
}
/**
* This is important for 2-level functions like `realpath.native` to retain the 2nd-level
* when patching the 1st-level.
*/
function patchedFunctionWithOriginalProperties(patchedFunction, original) {
	return Object.assign(patchedFunction, original);
}
const _patched = /* @__PURE__ */ new WeakMap();
function _patchMethod(obj, name, wrapper) {
	const original = obj[name];
	if (typeof original !== "function") return;
	let patched = _patched.get(obj);
	if (!patched) {
		patched = /* @__PURE__ */ new Set();
		_patched.set(obj, patched);
	}
	if (patched.has(name)) return;
	patched.add(name);
	obj[name] = wrapper(original);
}
function _patchSyncFunction(functionName, original, config) {
	const patchedFunction = function(...args) {
		const attributes = getSpanAttributes(functionName, args, config);
		return (0, _bugtrack_core.startSpan)({
			name: `fs.${functionName}`,
			onlyIfParent: true,
			attributes
		}, (span) => {
			try {
				return (0, _bugtrack_core.suppressTracing)(() => original.apply(this, args));
			} catch (error) {
				recordError(span, error, config);
				throw error;
			}
		});
	};
	return patchedFunctionWithOriginalProperties(patchedFunction, original);
}
function _patchCallbackFunction(functionName, original, config) {
	const patchedFunction = function(...args) {
		const lastIdx = args.length - 1;
		const cb = args[lastIdx];
		if (typeof cb !== "function") return original.apply(this, args);
		const attributes = getSpanAttributes(functionName, args, config);
		const span = (0, _bugtrack_core.startInactiveSpan)({
			name: `fs.${functionName}`,
			onlyIfParent: true,
			attributes
		});
		const parentSpan = (0, _bugtrack_core.getActiveSpan)();
		args[lastIdx] = function(...cbArgs) {
			const error = cbArgs[0];
			if (error) recordError(span, error, config);
			span.end();
			if (parentSpan) return (0, _bugtrack_core.withActiveSpan)(parentSpan, () => cb.apply(this, cbArgs));
			return cb.apply(this, cbArgs);
		};
		try {
			return (0, _bugtrack_core.suppressTracing)(() => original.apply(this, args));
		} catch (error) {
			recordError(span, error, config);
			span.end();
			throw error;
		}
	};
	return patchedFunctionWithOriginalProperties(patchedFunction, original);
}
function _patchExistsCallbackFunction(original, config) {
	const functionName = "exists";
	const patchedFunction = function(...args) {
		const lastIdx = args.length - 1;
		const cb = args[lastIdx];
		if (typeof cb !== "function") return original.apply(this, args);
		const attributes = getSpanAttributes(functionName, args, config);
		const span = (0, _bugtrack_core.startInactiveSpan)({
			name: `fs.${functionName}`,
			onlyIfParent: true,
			attributes
		});
		const parentSpan = (0, _bugtrack_core.getActiveSpan)();
		args[lastIdx] = function(...cbArgs) {
			span.end();
			if (parentSpan) return (0, _bugtrack_core.withActiveSpan)(parentSpan, () => cb.apply(this, cbArgs));
			return cb.apply(this, cbArgs);
		};
		try {
			return (0, _bugtrack_core.suppressTracing)(() => original.apply(this, args));
		} catch (error) {
			recordError(span, error, config);
			span.end();
			throw error;
		}
	};
	const functionWithOriginalProperties = patchedFunctionWithOriginalProperties(patchedFunction, original);
	const promisified = function(path) {
		return new Promise((resolve) => functionWithOriginalProperties(path, resolve));
	};
	Object.defineProperty(promisified, "name", { value: functionName });
	Object.defineProperty(functionWithOriginalProperties, util.promisify.custom, { value: promisified });
	return functionWithOriginalProperties;
}
function _patchPromiseFunction(functionName, original, config) {
	const patchedFunction = async function(...args) {
		const attributes = getSpanAttributes(functionName, args, config);
		return (0, _bugtrack_core.startSpan)({
			name: `fs.${functionName}`,
			onlyIfParent: true,
			attributes
		}, async (span) => {
			try {
				return await (0, _bugtrack_core.suppressTracing)(() => original.apply(this, args));
			} catch (error) {
				recordError(span, error, config);
				throw error;
			}
		});
	};
	return patchedFunctionWithOriginalProperties(patchedFunction, original);
}
function enableFsInstrumentation(config = {}) {
	for (const fName of SYNC_FUNCTIONS) {
		const { objectToPatch, functionNameToPatch } = indexFs(fs.default, fName);
		_patchMethod(objectToPatch, functionNameToPatch, (original) => _patchSyncFunction(fName, original, config));
	}
	for (const fName of CALLBACK_FUNCTIONS) {
		const { objectToPatch, functionNameToPatch } = indexFs(fs.default, fName);
		if (fName === "exists") _patchMethod(objectToPatch, functionNameToPatch, (original) => _patchExistsCallbackFunction(original, config));
		else _patchMethod(objectToPatch, functionNameToPatch, (original) => _patchCallbackFunction(fName, original, config));
	}
	const fsPromises = fs.default.promises;
	for (const fName of PROMISE_FUNCTIONS) _patchMethod(fsPromises, fName, (original) => _patchPromiseFunction(fName, original, config));
	try {
		syncBuiltinESMExports?.();
	} catch {}
}
/**
* Sets the error status on the span and, if configured, records the error type as a span attribute.
*/
function recordError(span, error, config) {
	span.setStatus({
		code: _bugtrack_core.SPAN_STATUS_ERROR,
		message: "internal_error"
	});
	if (config.recordErrorMessagesAsSpanAttributes && error instanceof Error) span.setAttribute(_bugtrack_conventions_attributes.ERROR_TYPE, error.code ?? error.name);
}
// src/integrations/fs/index.ts
const INTEGRATION_NAME$12 = "FileSystem";
/**
* Traces `fs` API operations, like reading and writing files.
*
* **WARNING:** This integration may add significant overhead to your application. Especially in scenarios with a lot of
* file I/O, like for example when running a framework dev server, including this integration can massively slow down
* your application.
*
* @param options Configuration for this integration.
*/
const fsIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((options = {}) => {
	return {
		name: INTEGRATION_NAME$12,
		setupOnce() {
			setImmediate(() => enableFsInstrumentation(options));
		}
	};
});
// src/integrations/tracing/koa.ts
/**
* Add a Koa error handler to capture errors to BugTrack.
*
* @deprecated The error handler is now registered automatically when the Koa app
* starts (via the orchestrion `koa` instrumentation), so calling this is no
* longer necessary. It remains a safe, idempotent operation, and is kept for
* setups where auto-registration is unavailable. This will be removed in a
* future major version.
*
* @param app The Koa app instance
*
* @example
* ```javascript
* const BugTrack = require('@bugtrack/node');
* const Koa = require("koa");
*
* const app = new Koa();
*
* // Add your routes, etc.
*
* app.listen(3000);
* ```
*/
const setupKoaErrorHandler = (app) => {
	(0, _bugtrack_server_utils.attachKoaErrorHandler)(app);
};
// src/integrations/featureFlagShims/launchDarkly.ts
/**
* This is a shim for the LaunchDarkly integration.
* We need this in order to not throw runtime errors when accidentally importing this on the server through a meta framework like Next.js.
*/
const launchDarklyIntegrationShim = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((_options) => {
	if (!(0, _bugtrack_core.isBrowser)()) (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("The launchDarklyIntegration() can only be used in the browser.");
	});
	return { name: "LaunchDarkly" };
});
/**
* This is a shim for the LaunchDarkly flag used handler.
*/
function buildLaunchDarklyFlagUsedHandlerShim() {
	if (!(0, _bugtrack_core.isBrowser)()) (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("The buildLaunchDarklyFlagUsedHandler() can only be used in the browser.");
	});
	return {
		name: "bugtrack-flag-auditor",
		type: "flag-used",
		synchronous: true,
		method: () => null
	};
}
// src/integrations/featureFlagShims/openFeature.ts
/**
* This is a shim for the OpenFeature integration.
* We need this in order to not throw runtime errors when accidentally importing this on the server through a meta framework like Next.js.
*/
const openFeatureIntegrationShim = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((_options) => {
	if (!(0, _bugtrack_core.isBrowser)()) (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("The openFeatureIntegration() can only be used in the browser.");
	});
	return { name: "OpenFeature" };
});
/**
* This is a shim for the OpenFeature integration hook.
*/
var OpenFeatureIntegrationHookShim = class {
	/**
	*
	*/
	constructor() {
		if (!(0, _bugtrack_core.isBrowser)()) (0, _bugtrack_core.consoleSandbox)(() => {
			console.warn("The OpenFeatureIntegrationHook can only be used in the browser.");
		});
	}
	/**
	*
	*/
	after() {}
	/**
	*
	*/
	error() {}
};
// src/integrations/featureFlagShims/statsig.ts
/**
* This is a shim for the Statsig integration.
* We need this in order to not throw runtime errors when accidentally importing this on the server through a meta framework like Next.js.
*/
const statsigIntegrationShim = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((_options) => {
	if (!(0, _bugtrack_core.isBrowser)()) (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("The statsigIntegration() can only be used in the browser.");
	});
	return { name: "Statsig" };
});
// src/integrations/featureFlagShims/unleash.ts
/**
* This is a shim for the Unleash integration.
* We need this in order to not throw runtime errors when accidentally importing this on the server through a meta framework like Next.js.
*/
const unleashIntegrationShim = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((_options) => {
	if (!(0, _bugtrack_core.isBrowser)()) (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("The unleashIntegration() can only be used in the browser.");
	});
	return { name: "Unleash" };
});
// src/integrations/featureFlagShims/growthbook.ts
/**
* Re-export the core GrowthBook integration for Node.js usage.
* The core integration is runtime-agnostic and works in both browser and Node environments.
*/
const growthbookIntegrationShim = _bugtrack_core.growthbookIntegration;
// src/integrations/childProcess.ts
const INTEGRATION_NAME$11 = "ChildProcess";
/**
* Capture breadcrumbs and events for child processes.
* For worker thread events, use `workerThreadsIntegration()` instead.
*/
const childProcessIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((options = {}) => {
	return {
		name: INTEGRATION_NAME$11,
		setup() {
			(0, _bugtrack_server_utils.subscribeDiagnosticsChannel)("child_process", (event) => {
				if ((0, _bugtrack_core.isObjectLike)(event) && "process" in event) captureChildProcessEvents(event.process, options);
			});
		}
	};
});
function captureChildProcessEvents(child, options) {
	let hasExited = false;
	let data;
	child.on("spawn", () => {
		if (child.spawnfile === "/usr/bin/sw_vers") {
			hasExited = true;
			return;
		}
		data = { spawnfile: child.spawnfile };
		if (options.includeChildProcessArgs) data.spawnargs = child.spawnargs;
	}).on("exit", (code) => {
		if (!hasExited) {
			hasExited = true;
			if (code !== null && code !== 0) (0, _bugtrack_core.addBreadcrumb)({
				category: "child_process",
				message: `Child process exited with code '${code}'`,
				level: code === 0 ? "info" : "warning",
				data
			});
		}
	}).on("error", (error) => {
		if (!hasExited) {
			hasExited = true;
			(0, _bugtrack_core.addBreadcrumb)({
				category: "child_process",
				message: `Child process errored with '${error.message}'`,
				level: "error",
				data
			});
		}
	});
}
// src/integrations/console.ts
/**
* Captures calls to the `console` API as breadcrumbs, also in AWS Lambda.
*/
const consoleIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((options = {}) => {
	return {
		name: "Console",
		setup(client) {
			if (process.env.LAMBDA_TASK_ROOT) (0, _bugtrack_core.maybeInstrument)("console", instrumentConsoleLambda);
			(0, _bugtrack_core.consoleIntegration)({
				...options,
				filter: [...options.filter || [], "[DEP0205] DeprecationWarning"]
			}).setup?.(client);
		}
	};
});
/**
* NOTE: This currently ignores the filter option.
* We can revisit this later.
*/
function instrumentConsoleLambda() {
	const consoleObj = _bugtrack_core.GLOBAL_OBJ?.console;
	if (!consoleObj) return;
	_bugtrack_core.CONSOLE_LEVELS.forEach((level) => {
		if (level in consoleObj) patchWithDefineProperty(consoleObj, level);
	});
}
function patchWithDefineProperty(consoleObj, level) {
	const nativeMethod = consoleObj[level];
	_bugtrack_core.originalConsoleMethods[level] = nativeMethod;
	let delegate = nativeMethod;
	let savedDelegate;
	let isExecuting = false;
	const wrapper = function(...args) {
		if (isExecuting) {
			nativeMethod.apply(consoleObj, args);
			return;
		}
		isExecuting = true;
		try {
			(0, _bugtrack_core.triggerHandlers)("console", {
				args,
				level
			});
			delegate.apply(consoleObj, args);
		} finally {
			isExecuting = false;
		}
	};
	(0, _bugtrack_core.markFunctionWrapped)(wrapper, nativeMethod);
	const sandboxBypass = nativeMethod.bind(consoleObj);
	_bugtrack_core.originalConsoleMethods[level] = sandboxBypass;
	try {
		let current = wrapper;
		Object.defineProperty(consoleObj, level, {
			configurable: true,
			enumerable: true,
			get() {
				return current;
			},
			set(newValue) {
				if (newValue === wrapper) {
					if (savedDelegate !== void 0) {
						delegate = savedDelegate;
						savedDelegate = void 0;
					}
					current = wrapper;
				} else if (newValue === sandboxBypass) {
					savedDelegate = delegate;
					current = sandboxBypass;
				} else if (typeof newValue === "function" && !newValue.__bugtrack_original__) {
					delegate = newValue;
					current = wrapper;
				} else current = newValue;
			}
		});
	} catch {
		(0, _bugtrack_core.fill)(consoleObj, level, function(originalConsoleMethod) {
			_bugtrack_core.originalConsoleMethods[level] = originalConsoleMethod;
			return function(...args) {
				(0, _bugtrack_core.triggerHandlers)("console", {
					args,
					level
				});
				_bugtrack_core.originalConsoleMethods[level]?.apply(this, args);
			};
		});
	}
}
// src/integrations/context.ts
const readFileAsync = /* @__PURE__ */ (0, node_util.promisify)(node_fs.readFile);
const readDirAsync = /* @__PURE__ */ (0, node_util.promisify)(node_fs.readdir);
const INTEGRATION_NAME$10 = "Context";
const _nodeContextIntegration = ((options = {}) => {
	const _options = {
		app: true,
		os: true,
		device: true,
		culture: true,
		cloudResource: true,
		...options
	};
	const appContext = _options.app ? getAppContext() : void 0;
	const deviceContext = _options.device ? getDeviceContext(_options.device) : void 0;
	const cultureContext = _options.culture ? getCultureContext() : void 0;
	const cloudResourceContext = _options.cloudResource ? getCloudResourceContext() : void 0;
	const osContextPromise = _options.os ? getOsContext() : void 0;
	const cachedSpanAttributes = {
		[_bugtrack_conventions_attributes.PROCESS_RUNTIME_ENGINE_NAME]: "v8",
		[_bugtrack_conventions_attributes.PROCESS_RUNTIME_ENGINE_VERSION]: process.versions.v8,
		...contextsToSpanAttributes({
			app: appContext,
			device: deviceContext,
			culture: cultureContext,
			cloud_resource: cloudResourceContext
		})
	};
	if (osContextPromise) osContextPromise.then((osCtx) => Object.assign(cachedSpanAttributes, contextsToSpanAttributes({ os: osCtx }))).catch(() => {});
	const contextsPromise = (async () => {
		const contexts = {};
		if (osContextPromise) contexts.os = await osContextPromise;
		if (appContext) contexts.app = appContext;
		if (deviceContext) contexts.device = deviceContext;
		if (cultureContext) contexts.culture = cultureContext;
		if (cloudResourceContext) contexts.cloud_resource = cloudResourceContext;
		return contexts;
	})();
	async function addContext(event) {
		const updatedContext = _updateContext(await contextsPromise);
		event.contexts = {
			...event.contexts,
			app: {
				...updatedContext.app,
				...event.contexts?.app
			},
			os: {
				...updatedContext.os,
				...event.contexts?.os
			},
			device: {
				...updatedContext.device,
				...event.contexts?.device
			},
			culture: {
				...updatedContext.culture,
				...event.contexts?.culture
			},
			cloud_resource: {
				...updatedContext.cloud_resource,
				...event.contexts?.cloud_resource
			}
		};
		return event;
	}
	return {
		name: INTEGRATION_NAME$10,
		processEvent(event) {
			return addContext(event);
		},
		processSegmentSpan(span) {
			(0, _bugtrack_core.safeSetSpanJSONAttributes)(span, cachedSpanAttributes);
			(0, _bugtrack_core.safeSetSpanJSONAttributes)(span, getDynamicSpanAttributes(appContext, deviceContext));
		}
	};
});
/**
* Adds context about the runtime, OS, device and app to events.
*/
const nodeContextIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(_nodeContextIntegration);
/**
* Updates the context with dynamic values that can change
*/
function _updateContext(contexts) {
	if (contexts.app?.app_memory) contexts.app.app_memory = process.memoryUsage().rss;
	if (contexts.app?.free_memory && typeof process.availableMemory === "function") {
		const freeMemory = process.availableMemory();
		if (freeMemory != null) contexts.app.free_memory = freeMemory;
	}
	if (contexts.device?.free_memory) contexts.device.free_memory = node_os.freemem();
	return contexts;
}
function contextsToSpanAttributes(contexts) {
	const attrs = {};
	const { app, device, os: osCtx, culture, cloud_resource } = contexts;
	if (app) {
		if (app.app_start_time) attrs[_bugtrack_conventions_attributes.APP_START_TIME] = app.app_start_time;
	}
	if (device) {
		if (device.arch) attrs[_bugtrack_conventions_attributes.DEVICE_ARCHS] = [device.arch];
		if (device.boot_time) attrs[_bugtrack_conventions_attributes.DEVICE_BOOT_TIME] = device.boot_time;
		if (device.memory_size != null) attrs[_bugtrack_conventions_attributes.DEVICE_MEMORY_SIZE] = device.memory_size;
		if (device.processor_count != null) attrs[_bugtrack_conventions_attributes.DEVICE_PROCESSOR_COUNT] = device.processor_count;
		if (device.cpu_description) attrs[_bugtrack_conventions_attributes.DEVICE_CPU_DESCRIPTION] = device.cpu_description;
		if (device.processor_frequency != null) attrs[_bugtrack_conventions_attributes.DEVICE_PROCESSOR_FREQUENCY] = device.processor_frequency;
	}
	if (osCtx) {
		if (osCtx.name) attrs[_bugtrack_conventions_attributes.OS_NAME] = osCtx.name;
		if (osCtx.version) attrs[_bugtrack_conventions_attributes.OS_VERSION] = osCtx.version;
		if (osCtx.kernel_version) attrs[_bugtrack_conventions_attributes.OS_KERNEL_VERSION] = osCtx.kernel_version;
		if (osCtx.build) attrs[_bugtrack_conventions_attributes.OS_BUILD] = osCtx.build;
	}
	if (culture) {
		if (culture.locale) attrs[_bugtrack_conventions_attributes.CULTURE_LOCALE] = culture.locale;
		if (culture.timezone) attrs[_bugtrack_conventions_attributes.CULTURE_TIMEZONE] = culture.timezone;
	}
	if (cloud_resource) {
		for (const [key, value] of Object.entries(cloud_resource)) if (value != null) attrs[key] = value;
	}
	return attrs;
}
function getDynamicSpanAttributes(appContext, deviceContext) {
	const attrs = {};
	if (appContext) {
		attrs["app.memory"] = process.memoryUsage().rss;
		if (typeof process.availableMemory === "function") {
			const freeMemory = process.availableMemory();
			if (freeMemory != null) attrs["app.free_memory"] = freeMemory;
		}
	}
	if (deviceContext?.free_memory != null) attrs[_bugtrack_conventions_attributes.DEVICE_FREE_MEMORY] = node_os.freemem();
	return attrs;
}
/**
* Returns the operating system context.
*
* Based on the current platform, this uses a different strategy to provide the
* most accurate OS information. Since this might involve spawning subprocesses
* or accessing the file system, this should only be executed lazily and cached.
*
*  - On macOS (Darwin), this will execute the `sw_vers` utility. The context
*    has a `name`, `version`, `build` and `kernel_version` set.
*  - On Linux, this will try to load a distribution release from `/etc` and set
*    the `name`, `version` and `kernel_version` fields.
*  - On all other platforms, only a `name` and `version` will be returned. Note
*    that `version` might actually be the kernel version.
*/
async function getOsContext() {
	const platformId = node_os.platform();
	switch (platformId) {
		case "darwin": return getDarwinInfo();
		case "linux": return getLinuxInfo();
		default: return {
			name: PLATFORM_NAMES[platformId] || platformId,
			version: node_os.release()
		};
	}
}
function getCultureContext() {
	try {
		if (typeof process.versions.icu !== "string") return;
		const january = /* @__PURE__ */ new Date(9e8);
		if (new Intl.DateTimeFormat("es", { month: "long" }).format(january) === "enero") {
			const options = Intl.DateTimeFormat().resolvedOptions();
			return {
				locale: options.locale,
				timezone: options.timeZone
			};
		}
	} catch {}
}
/**
* Get app context information from process
*/
function getAppContext() {
	const app_memory = process.memoryUsage().rss;
	const appContext = {
		app_start_time: (/* @__PURE__ */ new Date(Date.now() - process.uptime() * 1e3)).toISOString(),
		app_memory
	};
	if (typeof process.availableMemory === "function") {
		const freeMemory = process.availableMemory();
		if (freeMemory != null) appContext.free_memory = freeMemory;
	}
	return appContext;
}
/**
* Gets device information from os
*/
function getDeviceContext(deviceOpt) {
	const device = {};
	let uptime;
	try {
		uptime = node_os.uptime();
	} catch {}
	if (typeof uptime === "number") device.boot_time = (/* @__PURE__ */ new Date(Date.now() - uptime * 1e3)).toISOString();
	device.arch = node_os.arch();
	if (deviceOpt === true || deviceOpt.memory) {
		device.memory_size = node_os.totalmem();
		device.free_memory = node_os.freemem();
	}
	if (deviceOpt === true || deviceOpt.cpu) {
		const cpuInfo = node_os.cpus();
		const firstCpu = cpuInfo?.[0];
		if (firstCpu) {
			device.processor_count = cpuInfo.length;
			device.cpu_description = firstCpu.model;
			device.processor_frequency = firstCpu.speed;
		}
	}
	return device;
}
/** Mapping of Node's platform names to actual OS names. */
const PLATFORM_NAMES = {
	aix: "IBM AIX",
	freebsd: "FreeBSD",
	openbsd: "OpenBSD",
	sunos: "SunOS",
	win32: "Windows",
	ohos: "OpenHarmony",
	android: "Android"
};
/** Mapping of linux release files located in /etc to distributions. */
const LINUX_DISTROS = [
	{
		name: "fedora-release",
		distros: ["Fedora"]
	},
	{
		name: "redhat-release",
		distros: ["Red Hat Linux", "Centos"]
	},
	{
		name: "redhat_version",
		distros: ["Red Hat Linux"]
	},
	{
		name: "SuSE-release",
		distros: ["SUSE Linux"]
	},
	{
		name: "lsb-release",
		distros: ["Ubuntu Linux", "Arch Linux"]
	},
	{
		name: "debian_version",
		distros: ["Debian"]
	},
	{
		name: "debian_release",
		distros: ["Debian"]
	},
	{
		name: "arch-release",
		distros: ["Arch Linux"]
	},
	{
		name: "gentoo-release",
		distros: ["Gentoo Linux"]
	},
	{
		name: "novell-release",
		distros: ["SUSE Linux"]
	},
	{
		name: "alpine-release",
		distros: ["Alpine Linux"]
	}
];
/** Functions to extract the OS version from Linux release files. */
const LINUX_VERSIONS = {
	alpine: (content) => content,
	arch: (content) => matchFirst(/distrib_release=(.*)/, content),
	centos: (content) => matchFirst(/release ([^ ]+)/, content),
	debian: (content) => content,
	fedora: (content) => matchFirst(/release (..)/, content),
	mint: (content) => matchFirst(/distrib_release=(.*)/, content),
	red: (content) => matchFirst(/release ([^ ]+)/, content),
	suse: (content) => matchFirst(/VERSION = (.*)\n/, content),
	ubuntu: (content) => matchFirst(/distrib_release=(.*)/, content)
};
/**
* Executes a regular expression with one capture group.
*
* @param regex A regular expression to execute.
* @param text Content to execute the RegEx on.
* @returns The captured string if matched; otherwise undefined.
*/
function matchFirst(regex, text) {
	const match = regex.exec(text);
	return match ? match[1] : void 0;
}
/** Loads the macOS operating system context. */
async function getDarwinInfo() {
	const darwinInfo = {
		kernel_version: node_os.release(),
		name: "Mac OS X",
		version: `10.${Number(node_os.release().split(".")[0]) - 4}`
	};
	try {
		const output = await new Promise((resolve, reject) => {
			(0, node_child_process.execFile)("/usr/bin/sw_vers", (error, stdout) => {
				if (error) {
					reject(error);
					return;
				}
				resolve(stdout);
			});
		});
		darwinInfo.name = matchFirst(/^ProductName:\s+(.*)$/m, output);
		darwinInfo.version = matchFirst(/^ProductVersion:\s+(.*)$/m, output);
		darwinInfo.build = matchFirst(/^BuildVersion:\s+(.*)$/m, output);
	} catch {}
	return darwinInfo;
}
/** Returns a distribution identifier to look up version callbacks. */
function getLinuxDistroId(name) {
	return name.split(" ")[0].toLowerCase();
}
/** Loads the Linux operating system context. */
async function getLinuxInfo() {
	const linuxInfo = {
		kernel_version: node_os.release(),
		name: "Linux"
	};
	try {
		const etcFiles = await readDirAsync("/etc");
		const distroFile = LINUX_DISTROS.find((file) => etcFiles.includes(file.name));
		if (!distroFile) return linuxInfo;
		const distroPath = (0, node_path.join)("/etc", distroFile.name);
		const contents = (await readFileAsync(distroPath, { encoding: "utf-8" })).toLowerCase();
		const { distros } = distroFile;
		linuxInfo.name = distros.find((d) => contents.indexOf(getLinuxDistroId(d)) >= 0) || distros[0];
		const id = getLinuxDistroId(linuxInfo.name);
		linuxInfo.version = LINUX_VERSIONS[id]?.(contents);
	} catch {}
	return linuxInfo;
}
/**
* Grabs some information about hosting provider based on best effort.
*/
function getCloudResourceContext() {
	if (process.env.VERCEL) return {
		[_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "vercel",
		[_bugtrack_conventions_attributes.CLOUD_REGION]: process.env.VERCEL_REGION
	};
	else if (process.env.AWS_REGION) {
		const executionEnv = process.env.AWS_EXECUTION_ENV;
		return {
			[_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "aws",
			[_bugtrack_conventions_attributes.CLOUD_REGION]: process.env.AWS_REGION,
			[_bugtrack_conventions_attributes.CLOUD_PLATFORM]: executionEnv?.startsWith("AWS_Lambda") ? "aws_lambda" : executionEnv
		};
	} else if (process.env.GCP_PROJECT) return { [_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "gcp" };
	else if (process.env.ALIYUN_REGION_ID) return {
		[_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "alibaba_cloud",
		[_bugtrack_conventions_attributes.CLOUD_REGION]: process.env.ALIYUN_REGION_ID
	};
	else if (process.env.WEBSITE_SITE_NAME && process.env.REGION_NAME) return {
		[_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "azure",
		[_bugtrack_conventions_attributes.CLOUD_REGION]: process.env.REGION_NAME
	};
	else if (process.env.IBM_CLOUD_REGION) return {
		[_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "ibm_cloud",
		[_bugtrack_conventions_attributes.CLOUD_REGION]: process.env.IBM_CLOUD_REGION
	};
	else if (process.env.TENCENTCLOUD_REGION) return {
		[_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "tencent_cloud",
		[_bugtrack_conventions_attributes.CLOUD_REGION]: process.env.TENCENTCLOUD_REGION,
		[_bugtrack_conventions_attributes.CLOUD_ACCOUNT_ID]: process.env.TENCENTCLOUD_APPID,
		[_bugtrack_conventions_attributes.CLOUD_AVAILABILITY_ZONE]: process.env.TENCENTCLOUD_ZONE
	};
	else if (process.env.NETLIFY) return { [_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "netlify" };
	else if (process.env.FLY_REGION) return {
		[_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "fly.io",
		[_bugtrack_conventions_attributes.CLOUD_REGION]: process.env.FLY_REGION
	};
	else if (process.env.DYNO) return { [_bugtrack_conventions_attributes.CLOUD_PROVIDER]: "heroku" };
	else return;
}
// src/integrations/contextlines.ts
const SOURCE_FILE_EXTENSION = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|mdx)$/;
const LRU_FILE_CONTENTS_CACHE = /* @__PURE__ */ new _bugtrack_core.LRUMap(10);
const LRU_FILE_CONTENTS_FS_READ_FAILED = /* @__PURE__ */ new _bugtrack_core.LRUMap(20);
const DEFAULT_LINES_OF_CONTEXT = 5;
const INTEGRATION_NAME$9 = "ContextLines";
/**
* Get or init map value
*/
function emplace(map, key, contents) {
	const value = map.get(key);
	if (value === void 0) {
		map.set(key, contents);
		return contents;
	}
	return value;
}
/**
* Determines if context lines should be skipped for a file.
* - node: prefixed modules are part of the runtime and cannot be resolved to a file
* - data: skip json, wasm and inline js https://nodejs.org/api/esm.html#data-imports
* - .min.(mjs|cjs|js) files are and not useful since they dont point to the original source
* - anything that is not a JavaScript or TypeScript source file. Frame filenames come
*   from the parsed `error.stack` string, which application code can overwrite with
*   external input, so we must not read arbitrary files off the filesystem.
* - UNC paths (`\\host\share`), because on Windows reading one opens an SMB connection.
*/
function shouldSkipContextLinesForFile(path) {
	if (path.startsWith("node:")) return true;
	if (path.startsWith("data:")) return true;
	if (/^[\\/]{2}/.test(path)) return true;
	const pathname = path.toLowerCase();
	if (pathname.endsWith(".min.js")) return true;
	if (pathname.endsWith(".min.cjs")) return true;
	if (pathname.endsWith(".min.mjs")) return true;
	return !SOURCE_FILE_EXTENSION.test(pathname);
}
/**
* Determines if we should skip contextlines based off the max lineno and colno values.
*/
function shouldSkipContextLinesForFrame(frame) {
	if (frame.lineno !== void 0 && frame.lineno > 1e4) return true;
	if (frame.colno !== void 0 && frame.colno > 1e3) return true;
	return false;
}
/**
* Checks if we have all the contents that we need in the cache.
*/
function rangeExistsInContentCache(file, range) {
	const contents = LRU_FILE_CONTENTS_CACHE.get(file);
	if (contents === void 0) return false;
	for (let i = range[0]; i <= range[1]; i++) if (contents[i] === void 0) return false;
	return true;
}
/**
* Creates contiguous ranges of lines to read from a file. In the case where context lines overlap,
* the ranges are merged to create a single range.
*/
function makeLineReaderRanges(lines, linecontext) {
	if (!lines.length) return [];
	let i = 0;
	const line = lines[0];
	if (typeof line !== "number") return [];
	let current = makeContextRange(line, linecontext);
	const out = [];
	while (true) {
		if (i === lines.length - 1) {
			out.push(current);
			break;
		}
		const next = lines[i + 1];
		if (typeof next !== "number") break;
		if (next <= current[1]) current[1] = next + linecontext;
		else {
			out.push(current);
			current = makeContextRange(next, linecontext);
		}
		i++;
	}
	return out;
}
/**
* Extracts lines from a file and stores them in a cache.
*/
function getContextLinesFromFile(path, ranges, output) {
	return new Promise((resolve, _reject) => {
		const stream = (0, node_fs.createReadStream)(path);
		const lineReaded = (0, node_readline.createInterface)({ input: stream });
		function destroyStreamAndResolve() {
			stream.destroy();
			resolve();
		}
		let lineNumber = 0;
		let currentRangeIndex = 0;
		const range = ranges[currentRangeIndex];
		if (range === void 0) {
			destroyStreamAndResolve();
			return;
		}
		let rangeStart = range[0];
		let rangeEnd = range[1];
		function onStreamError(e) {
			LRU_FILE_CONTENTS_FS_READ_FAILED.set(path, 1);
			DEBUG_BUILD && _bugtrack_core.debug.error(`Failed to read file: ${path}. Error: ${e}`);
			lineReaded.close();
			lineReaded.removeAllListeners();
			destroyStreamAndResolve();
		}
		stream.on("error", onStreamError);
		lineReaded.on("error", onStreamError);
		lineReaded.on("close", destroyStreamAndResolve);
		lineReaded.on("line", (line) => {
			lineNumber++;
			if (lineNumber < rangeStart) return;
			output[lineNumber] = (0, _bugtrack_core.snipLine)(line, 0);
			if (lineNumber >= rangeEnd) {
				if (currentRangeIndex === ranges.length - 1) {
					lineReaded.close();
					lineReaded.removeAllListeners();
					return;
				}
				currentRangeIndex++;
				const range = ranges[currentRangeIndex];
				if (range === void 0) {
					lineReaded.close();
					lineReaded.removeAllListeners();
					return;
				}
				rangeStart = range[0];
				rangeEnd = range[1];
			}
		});
	});
}
/**
* Adds surrounding (context) lines of the line that an exception occurred on to the event.
* This is done by reading the file line by line and extracting the lines. The extracted lines are stored in
* a cache to prevent multiple reads of the same file. Failures to read a file are similarly cached to prevent multiple
* failing reads from happening.
*/
async function addSourceContext(event, contextLines) {
	const filesToLines = {};
	if (contextLines > 0 && event.exception?.values) for (const exception of event.exception.values) {
		if (!exception.stacktrace?.frames?.length) continue;
		for (let i = exception.stacktrace.frames.length - 1; i >= 0; i--) {
			const frame = exception.stacktrace.frames[i];
			const filename = frame?.filename && (0, _bugtrack_core.stripUrlQueryAndFragment)(frame.filename);
			if (!frame || typeof filename !== "string" || typeof frame.lineno !== "number" || shouldSkipContextLinesForFile(filename) || shouldSkipContextLinesForFrame(frame)) continue;
			if (!filesToLines[filename]) filesToLines[filename] = [];
			filesToLines[filename].push(frame.lineno);
		}
	}
	const files = Object.keys(filesToLines);
	if (files.length == 0) return event;
	const readlinePromises = [];
	for (const file of files) {
		if (LRU_FILE_CONTENTS_FS_READ_FAILED.get(file)) continue;
		const filesToLineRanges = filesToLines[file];
		if (!filesToLineRanges) continue;
		filesToLineRanges.sort((a, b) => a - b);
		const ranges = makeLineReaderRanges(filesToLineRanges, contextLines);
		if (ranges.every((r) => rangeExistsInContentCache(file, r))) continue;
		const cache = emplace(LRU_FILE_CONTENTS_CACHE, file, {});
		readlinePromises.push(getContextLinesFromFile(file, ranges, cache));
	}
	await Promise.all(readlinePromises).catch(() => {
		DEBUG_BUILD && _bugtrack_core.debug.log("Failed to read one or more source files and resolve context lines");
	});
	if (contextLines > 0 && event.exception?.values) {
		for (const exception of event.exception.values) if (exception.stacktrace?.frames && exception.stacktrace.frames.length > 0) addSourceContextToFrames(exception.stacktrace.frames, contextLines, LRU_FILE_CONTENTS_CACHE);
	}
	return event;
}
/** Adds context lines to frames */
function addSourceContextToFrames(frames, contextLines, cache) {
	for (const frame of frames) if (frame.filename && frame.context_line === void 0 && typeof frame.lineno === "number") {
		const contents = cache.get((0, _bugtrack_core.stripUrlQueryAndFragment)(frame.filename));
		if (contents === void 0) continue;
		addContextToFrame(frame.lineno, frame, contextLines, contents);
	}
}
/**
* Clears the context lines from a frame, used to reset a frame to its original state
* if we fail to resolve all context lines for it.
*/
function clearLineContext(frame) {
	delete frame.pre_context;
	delete frame.context_line;
	delete frame.post_context;
}
/**
* Resolves context lines before and after the given line number and appends them to the frame;
*/
function addContextToFrame(lineno, frame, contextLines, contents) {
	if (frame.lineno === void 0 || contents === void 0) {
		DEBUG_BUILD && _bugtrack_core.debug.error("Cannot resolve context for frame with no lineno or file contents");
		return;
	}
	frame.pre_context = [];
	for (let i = makeRangeStart(lineno, contextLines); i < lineno; i++) {
		const line = contents[i];
		if (line === void 0) {
			clearLineContext(frame);
			DEBUG_BUILD && _bugtrack_core.debug.error(`Could not find line ${i} in file ${frame.filename}`);
			return;
		}
		frame.pre_context.push(line);
	}
	if (contents[lineno] === void 0) {
		clearLineContext(frame);
		DEBUG_BUILD && _bugtrack_core.debug.error(`Could not find line ${lineno} in file ${frame.filename}`);
		return;
	}
	frame.context_line = contents[lineno];
	const end = makeRangeEnd(lineno, contextLines);
	frame.post_context = [];
	for (let i = lineno + 1; i <= end; i++) {
		const line = contents[i];
		if (line === void 0) break;
		frame.post_context.push(line);
	}
}
function makeRangeStart(line, linecontext) {
	return Math.max(1, line - linecontext);
}
function makeRangeEnd(line, linecontext) {
	return line + linecontext;
}
function makeContextRange(line, linecontext) {
	return [makeRangeStart(line, linecontext), makeRangeEnd(line, linecontext)];
}
/** Exported only for tests, as a type-safe variant. */
const _contextLinesIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME$9,
		processEvent(event, _hint, client) {
			return addSourceContext(event, options.frameContextLines ?? client?.getDataCollectionOptions().frameContextLines ?? DEFAULT_LINES_OF_CONTEXT);
		}
	};
});
/**
* Adds the source code around each stack frame line to events.
*/
const contextLinesIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(_contextLinesIntegration);
// src/utils/debug.ts
let cachedDebuggerEnabled;
/**
* Was the debugger enabled when this function was first called?
*/
async function isDebuggerEnabled() {
	if (cachedDebuggerEnabled === void 0) try {
		cachedDebuggerEnabled = !!(await import("node:inspector")).url();
	} catch {
		cachedDebuggerEnabled = false;
	}
	return cachedDebuggerEnabled;
}
// src/integrations/local-variables/common.ts
/**
* Filters captured frame variables by name according to a `dataCollection.stackFrameVariables` behavior.
*
* `true` keeps all variables (built-in sensitive names are still scrubbed), `false` drops them all, and the
* `{ allow: [...] }` / `{ deny: [...] }` forms filter by variable name.
*/
function filterFrameVariables(vars, behavior) {
	return (0, _bugtrack_core._INTERNAL_filterKeyValueData)(vars, behavior);
}
/**
* The key used to store the local variables on the error object.
*/
const LOCAL_VARIABLES_KEY = "__BUGTRACK_ERROR_LOCAL_VARIABLES__";
/** Could this be an anonymous function? */
function isAnonymous(name) {
	return name !== void 0 && (name.length === 0 || name === "?" || name === "<anonymous>");
}
/** Do the function names appear to match? */
function functionNamesMatch(a, b) {
	return a === b || `Object.${a}` === b || a === `Object.${b}` || isAnonymous(a) && isAnonymous(b);
}
// src/integrations/local-variables/local-variables-async.ts
const base64WorkerScript$1 = "LyohIEBidWd0cmFjay9ub2RlIDExLjI5LjAgKGxvY2FsKSB8IGh0dHBzOi8vZ2l0aHViLmNvbS9idWd0cmFjay9idWd0cmFjay1qYXZhc2NyaXB0ICovCmltcG9ydHtTZXNzaW9uIGFzIGV9ZnJvbSJub2RlOmluc3BlY3Rvci9wcm9taXNlcyI7aW1wb3J0e3dvcmtlckRhdGEgYXMgdH1mcm9tIm5vZGU6d29ya2VyX3RocmVhZHMiO2NvbnN0IG49Z2xvYmFsVGhpcyxyPXt9O2Z1bmN0aW9uIGkoZSl7aWYoIShgY29uc29sZWBpbiBuKSlyZXR1cm4gZSgpO2xldCB0PW4uY29uc29sZSxpPXt9LGE9T2JqZWN0LmtleXMocik7YS5mb3JFYWNoKGU9PntsZXQgbj1yW2VdO2lbZV09dFtlXSx0W2VdPW59KTt0cnl7cmV0dXJuIGUoKX1maW5hbGx5e2EuZm9yRWFjaChlPT57dFtlXT1pW2VdfSl9fQovKiEgX19CVUdUUkFDS19TREtfU09VUkNFX18gKi8KY29uc3QgYT1gX19CVUdUUkFDS19FUlJPUl9MT0NBTF9WQVJJQUJMRVNfX2A7ZnVuY3Rpb24gbyhlLHQsbil7bGV0IHI9MCxpPTUsYT0wO3JldHVybiBzZXRJbnRlcnZhbCgoKT0+e2E9PT0wP3I+ZSYmKGkqPTIsbihpKSxpPjg2NDAwJiYoaT04NjQwMCksYT1pKTooLS1hLGE9PT0wJiZ0KCkpLHI9MH0sMWUzKS51bnJlZigpLCgpPT57cis9MX19Y29uc3Qgcz10O2Z1bmN0aW9uIGMoLi4uZSl7cy5kZWJ1ZyYmaSgoKT0+Y29uc29sZS5sb2coYFtMb2NhbFZhcmlhYmxlcyBXb3JrZXJdYCwuLi5lKSl9YXN5bmMgZnVuY3Rpb24gbChlLHQsbixyKXtyW25dPShhd2FpdCBlLnBvc3QoYFJ1bnRpbWUuZ2V0UHJvcGVydGllc2Ase29iamVjdElkOnQsb3duUHJvcGVydGllczohMH0pKS5yZXN1bHQuZmlsdGVyKGU9PmUubmFtZSE9PWBsZW5ndGhgJiYhaXNOYU4ocGFyc2VJbnQoZS5uYW1lLDEwKSkpLnNvcnQoKGUsdCk9PnBhcnNlSW50KGUubmFtZSwxMCktcGFyc2VJbnQodC5uYW1lLDEwKSkubWFwKGU9PmUudmFsdWU/LnZhbHVlKX1hc3luYyBmdW5jdGlvbiB1KGUsdCxuLHIpe3Jbbl09KGF3YWl0IGUucG9zdChgUnVudGltZS5nZXRQcm9wZXJ0aWVzYCx7b2JqZWN0SWQ6dCxvd25Qcm9wZXJ0aWVzOiEwfSkpLnJlc3VsdC5tYXAoZT0+W2UubmFtZSxlLnZhbHVlPy52YWx1ZV0pLnJlZHVjZSgoZSxbdCxuXSk9PihlW3RdPW4sZSkse30pfWZ1bmN0aW9uIGQoZSx0KXtlLnZhbHVlJiYoYHZhbHVlYGluIGUudmFsdWU/ZS52YWx1ZS52YWx1ZT09PXZvaWQgMHx8ZS52YWx1ZS52YWx1ZT09PW51bGw/dFtlLm5hbWVdPWA8JHtlLnZhbHVlLnZhbHVlfT5gOnRbZS5uYW1lXT1lLnZhbHVlLnZhbHVlOmBkZXNjcmlwdGlvbmBpbiBlLnZhbHVlJiZlLnZhbHVlLnR5cGUhPT1gZnVuY3Rpb25gP3RbZS5uYW1lXT1gPCR7ZS52YWx1ZS5kZXNjcmlwdGlvbn0+YDplLnZhbHVlLnR5cGU9PT1gdW5kZWZpbmVkYCYmKHRbZS5uYW1lXT1gPHVuZGVmaW5lZD5gKSl9YXN5bmMgZnVuY3Rpb24gZihlLHQpe2xldCBuPWF3YWl0IGUucG9zdChgUnVudGltZS5nZXRQcm9wZXJ0aWVzYCx7b2JqZWN0SWQ6dCxvd25Qcm9wZXJ0aWVzOiEwfSkscj17fTtmb3IobGV0IHQgb2Ygbi5yZXN1bHQpdC52YWx1ZT8ub2JqZWN0SWQmJnQudmFsdWUuY2xhc3NOYW1lPT09YEFycmF5YD9hd2FpdCBsKGUsdC52YWx1ZS5vYmplY3RJZCx0Lm5hbWUscik6dC52YWx1ZT8ub2JqZWN0SWQmJnQudmFsdWUuY2xhc3NOYW1lPT09YE9iamVjdGA/YXdhaXQgdShlLHQudmFsdWUub2JqZWN0SWQsdC5uYW1lLHIpOnQudmFsdWUmJmQodCxyKTtyZXR1cm4gcn1sZXQgcDthc3luYyBmdW5jdGlvbiBtKGUse3JlYXNvbjp0LGRhdGE6e29iamVjdElkOm59LGNhbGxGcmFtZXM6cn0pe2lmKHQhPT1gZXhjZXB0aW9uYCYmdCE9PWBwcm9taXNlUmVqZWN0aW9uYHx8KHA/LigpLG49PW51bGwpKXJldHVybjtsZXQgaT1bXTtmb3IobGV0IHQ9MDt0PHIubGVuZ3RoO3QrKyl7bGV0e3Njb3BlQ2hhaW46bixmdW5jdGlvbk5hbWU6YSx0aGlzOm99PXJbdF0scz1uLmZpbmQoZT0+ZS50eXBlPT09YGxvY2FsYCksYz1vLmNsYXNzTmFtZT09PWBnbG9iYWxgfHwhby5jbGFzc05hbWU/YTpgJHtvLmNsYXNzTmFtZX0uJHthfWA7aWYocz8ub2JqZWN0Lm9iamVjdElkPT09dm9pZCAwKWlbdF09e2Z1bmN0aW9uOmN9O2Vsc2V7bGV0IG49YXdhaXQgZihlLHMub2JqZWN0Lm9iamVjdElkKTtpW3RdPXtmdW5jdGlvbjpjLHZhcnM6bn19fWF3YWl0IGUucG9zdChgUnVudGltZS5jYWxsRnVuY3Rpb25PbmAse2Z1bmN0aW9uRGVjbGFyYXRpb246YGZ1bmN0aW9uKCkgeyB0aGlzLiR7YX0gPSB0aGlzLiR7YX0gfHwgJHtKU09OLnN0cmluZ2lmeShpKX07IH1gLHNpbGVudDohMCxvYmplY3RJZDpufSksYXdhaXQgZS5wb3N0KGBSdW50aW1lLnJlbGVhc2VPYmplY3RgLHtvYmplY3RJZDpufSl9YXN5bmMgZnVuY3Rpb24gaCgpe2xldCB0PW5ldyBlO3QuY29ubmVjdFRvTWFpblRocmVhZCgpLGMoYENvbm5lY3RlZCB0byBtYWluIHRocmVhZGApO2xldCBuPSExO3Qub24oYERlYnVnZ2VyLnJlc3VtZWRgLCgpPT57bj0hMX0pLHQub24oYERlYnVnZ2VyLnBhdXNlZGAsZT0+e249ITAsbSh0LGUucGFyYW1zKS50aGVuKGFzeW5jKCk9PntuJiZhd2FpdCB0LnBvc3QoYERlYnVnZ2VyLnJlc3VtZWApfSxhc3luYyBlPT57biYmYXdhaXQgdC5wb3N0KGBEZWJ1Z2dlci5yZXN1bWVgKX0pfSksYXdhaXQgdC5wb3N0KGBEZWJ1Z2dlci5lbmFibGVgKTtsZXQgcj1zLmNhcHR1cmVBbGxFeGNlcHRpb25zIT09ITE7YXdhaXQgdC5wb3N0KGBEZWJ1Z2dlci5zZXRQYXVzZU9uRXhjZXB0aW9uc2Ase3N0YXRlOnI/YGFsbGA6YHVuY2F1Z2h0YH0pLHImJihwPW8ocy5tYXhFeGNlcHRpb25zUGVyU2Vjb25kfHw1MCxhc3luYygpPT57YyhgUmF0ZS1saW1pdCBsaWZ0ZWQuYCksYXdhaXQgdC5wb3N0KGBEZWJ1Z2dlci5zZXRQYXVzZU9uRXhjZXB0aW9uc2Ase3N0YXRlOmBhbGxgfSl9LGFzeW5jIGU9PntjKGBSYXRlLWxpbWl0IGV4Y2VlZGVkLiBEaXNhYmxpbmcgY2FwdHVyaW5nIG9mIGNhdWdodCBleGNlcHRpb25zIGZvciAke2V9IHNlY29uZHMuYCksYXdhaXQgdC5wb3N0KGBEZWJ1Z2dlci5zZXRQYXVzZU9uRXhjZXB0aW9uc2Ase3N0YXRlOmB1bmNhdWdodGB9KX0pKX1oKCkuY2F0Y2goZT0+e2MoYEZhaWxlZCB0byBzdGFydCBkZWJ1Z2dlcmAsZSl9KSxzZXRJbnRlcnZhbCgoKT0+e30sMWU0KTs=";
function log$1(...args) {
	_bugtrack_core.debug.log("[LocalVariables]", ...args);
}
/**
* Adds local variables to exception frames
*/
const localVariablesAsyncIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(((integrationOptions = {}) => {
	function addLocalVariablesToException(exception, localVariables, behavior) {
		if (behavior === false) return;
		const frames = (exception.stacktrace?.frames || []).filter((frame) => frame.function !== "new Promise");
		for (let i = 0; i < frames.length; i++) {
			const frameIndex = frames.length - i - 1;
			const frameLocalVariables = localVariables[i];
			const frame = frames[frameIndex];
			if (!frame || !frameLocalVariables) break;
			if (frameLocalVariables.vars === void 0 || frame.in_app === false && integrationOptions.includeOutOfAppFrames !== true || !functionNamesMatch(frame.function, frameLocalVariables.function)) continue;
			frame.vars = filterFrameVariables(frameLocalVariables.vars, behavior);
		}
	}
	function addLocalVariablesToEvent(event, hint) {
		if (hint.originalException && typeof hint.originalException === "object" && "__BUGTRACK_ERROR_LOCAL_VARIABLES__" in hint.originalException && Array.isArray(hint.originalException["__BUGTRACK_ERROR_LOCAL_VARIABLES__"])) {
			const behavior = (0, _bugtrack_core.getClient)()?.getDataCollectionOptions().stackFrameVariables ?? true;
			for (const exception of event.exception?.values || []) addLocalVariablesToException(exception, hint.originalException[LOCAL_VARIABLES_KEY], behavior);
			hint.originalException[LOCAL_VARIABLES_KEY] = void 0;
		}
		return event;
	}
	async function startInspector() {
		const inspector = await import("node:inspector");
		if (!inspector.url()) inspector.open(0);
	}
	function startWorker(options) {
		const worker = new node_worker_threads.Worker(new URL(`data:application/javascript;base64,${base64WorkerScript$1}`), {
			workerData: options,
			execArgv: [],
			env: {
				...process.env,
				NODE_OPTIONS: void 0
			}
		});
		process.on("exit", () => {
			worker.terminate();
		});
		worker.once("error", (err) => {
			log$1("Worker error", err);
		});
		worker.once("exit", (code) => {
			log$1("Worker exit", code);
		});
		worker.unref();
	}
	return {
		name: "LocalVariablesAsync",
		async setup(client) {
			if (!client.getOptions().includeLocalVariables) return;
			if (await isDebuggerEnabled()) {
				_bugtrack_core.debug.warn("Local variables capture has been disabled because the debugger was already enabled");
				return;
			}
			const options = {
				...integrationOptions,
				debug: _bugtrack_core.debug.isEnabled()
			};
			startInspector().then(() => {
				try {
					startWorker(options);
				} catch (e) {
					_bugtrack_core.debug.error("Failed to start worker", e);
				}
			}, (e) => {
				_bugtrack_core.debug.error("Failed to start inspector", e);
			});
		},
		processEvent(event, hint) {
			return addLocalVariablesToEvent(event, hint);
		}
	};
}));
// src/integrations/local-variables/index.ts
/**
* Adds the values of local variables to the stack frames of captured exceptions. Active when `includeLocalVariables:
* true` is set.
*/
const localVariablesIntegration = (options = {}) => {
	return localVariablesAsyncIntegration(options);
};
// src/integrations/modules.ts
let moduleCache;
let pendingModules;
/**
* How long events wait for the reads. Waiting events take up space in the client's event buffer, which drops events when
* it is full, and use up the timeout of `flush()`. So on a slow disk, it is better to send them without modules.
*/
const MAX_WAIT_MS = 200;
const INTEGRATION_NAME$8 = "Modules";
/** Reads the module versions that a bundler injected at build time. */
function getServerModules() {
	let serverModules;
	try {
		serverModules = __BUGTRACK_SERVER_MODULES__;
	} catch {
		return {};
	}
	if (typeof serverModules !== "string") return serverModules || {};
	try {
		return JSON.parse(serverModules);
	} catch {
		return {};
	}
}
const _modulesIntegration = (() => {
	return {
		name: INTEGRATION_NAME$8,
		processEvent(event) {
			const modules = getAvailableModules();
			return modules ? addModules(event, modules) : loadModules().then((loaded) => addModules(event, loaded));
		},
		getModules: _getModules
	};
});
/**
* Adds the names and versions of your app's installed packages to events.
*/
const modulesIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(_modulesIntegration);
function addModules(event, modules) {
	if (modules) event.modules = {
		...event.modules,
		...modules
	};
	return event;
}
function readFileIfExists(path) {
	try {
		return (0, node_fs.existsSync)(path) ? (0, node_fs.readFileSync)(path, "utf8") : void 0;
	} catch {
		return;
	}
}
function readFileIfExistsAsync(path) {
	return new Promise((resolve) => {
		(0, node_fs.readFile)(path, "utf8", (error, content) => resolve(error ? void 0 : content));
	});
}
/** Files loaded through the CommonJS loader, which includes CommonJS packages imported from ESM. */
function getLoadedCommonJsFiles() {
	try {
		return Object.keys(node_module.Module._cache || {});
	} catch {
		return [];
	}
}
function getCollectOptions() {
	return {
		entryPath: process.argv[1],
		cwd: process.cwd(),
		loadedFiles: getLoadedCommonJsFiles()
	};
}
/** The modules that are known without reading files: cached ones, or exact versions that the build resolved. */
function getAvailableModules() {
	if (!moduleCache) {
		const serverModules = getServerModules();
		if (Object.keys(serverModules).length) moduleCache = serverModules;
	}
	return moduleCache;
}
/**
* Reads the modules once, without blocking the event loop. All events share the reads and the time limit. After the
* limit, events get no modules until the reads are done.
*/
function loadModules() {
	if (!pendingModules) {
		const reads = (0, _bugtrack_core.suppressTracing)(() => (0, _bugtrack_core_server.collectInstalledModulesAsync)({
			readFile: readFileIfExistsAsync,
			...getCollectOptions()
		})).then((modules) => moduleCache = modules);
		const timeLimit = new Promise((resolve) => {
			(0, _bugtrack_core_server._INTERNAL_safeUnref)(setTimeout(() => {
				DEBUG_BUILD && !moduleCache && _bugtrack_core.debug.log(`[Modules] Still reading module versions after ${MAX_WAIT_MS} ms, sending events without them.`);
				resolve(void 0);
			}, MAX_WAIT_MS));
		});
		pendingModules = Promise.race([reads, timeLimit]);
	}
	return pendingModules;
}
/** Fetches the list of modules and the versions loaded by the entry file for your node.js app. */
function _getModules() {
	return getAvailableModules() || (moduleCache = (0, _bugtrack_core_server.collectInstalledModules)({
		readFile: readFileIfExists,
		...getCollectOptions()
	}));
}
// src/utils/errorhandling.ts
const DEFAULT_SHUTDOWN_TIMEOUT = 2e3;
let isShuttingDown = false;
/**
* @hidden
*/
function logAndExitProcess(error) {
	if (isShuttingDown) return;
	isShuttingDown = true;
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.error(error);
	});
	const client = (0, _bugtrack_core.getClient)();
	if (client === void 0) {
		DEBUG_BUILD && _bugtrack_core.debug.warn("No NodeClient was defined, we are exiting the process now.");
		global.process.exit(1);
		return;
	}
	const options = client.getOptions();
	const timeout = options?.shutdownTimeout && options.shutdownTimeout > 0 ? options.shutdownTimeout : DEFAULT_SHUTDOWN_TIMEOUT;
	client.close(timeout).then((result) => {
		if (!result) DEBUG_BUILD && _bugtrack_core.debug.warn("We reached the timeout for emptying the request buffer, still exiting now!");
		global.process.exit(1);
	}, (error) => {
		DEBUG_BUILD && _bugtrack_core.debug.error(error);
		global.process.exit(1);
	});
}
// src/integrations/onuncaughtexception.ts
const INTEGRATION_NAME$7 = "OnUncaughtException";
/**
* Captures uncaught exceptions and, by default, exits the process afterwards like Node.js does.
*
* Without this integration, uncaught exceptions are not captured, so only remove it if you really need to.
*/
const onUncaughtExceptionIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((options = {}) => {
	const optionsWithDefaults = {
		exitEvenIfOtherHandlersAreRegistered: false,
		...options
	};
	return {
		name: INTEGRATION_NAME$7,
		setup(client) {
			if (!worker_threads.isMainThread) return;
			global.process.on("uncaughtException", makeErrorHandler(client, optionsWithDefaults));
		}
	};
});
/** Exported only for tests */
function makeErrorHandler(client, options) {
	const timeout = 2e3;
	let caughtFirstError = false;
	let caughtSecondError = false;
	let calledFatalError = false;
	let firstError;
	const clientOptions = client.getOptions();
	return Object.assign((error) => {
		let onFatalError = logAndExitProcess;
		if (options.onFatalError) onFatalError = options.onFatalError;
		else if (clientOptions.onFatalError) onFatalError = clientOptions.onFatalError;
		const processWouldExit = global.process.listeners("uncaughtException").filter((listener) => {
			return listener.name !== "domainUncaughtExceptionClear" && listener._errorHandler !== true;
		}).length === 0;
		const shouldApplyFatalHandlingLogic = options.exitEvenIfOtherHandlersAreRegistered || processWouldExit;
		if (!caughtFirstError) {
			firstError = error;
			caughtFirstError = true;
			if ((0, _bugtrack_core.getClient)() === client) (0, _bugtrack_core.captureException)(error, {
				originalException: error,
				captureContext: { level: "fatal" },
				mechanism: {
					handled: false,
					type: "auto.node.onuncaughtexception"
				}
			});
			if (!calledFatalError && shouldApplyFatalHandlingLogic) {
				calledFatalError = true;
				onFatalError(error);
			}
		} else if (shouldApplyFatalHandlingLogic) {
			if (calledFatalError) {
				DEBUG_BUILD && _bugtrack_core.debug.warn("uncaught exception after calling fatal error shutdown callback - this is bad! forcing shutdown");
				logAndExitProcess(error);
			} else if (!caughtSecondError) {
				caughtSecondError = true;
				setTimeout(() => {
					if (!calledFatalError) {
						calledFatalError = true;
						onFatalError(firstError, error);
					}
				}, timeout);
			}
		}
	}, { _errorHandler: true });
}
// src/integrations/onunhandledrejection.ts
const INTEGRATION_NAME$6 = "OnUnhandledRejection";
const DEFAULT_IGNORES = [{ name: "AI_NoOutputGeneratedError" }, { name: "AbortError" }];
const _onUnhandledRejectionIntegration = ((options = {}) => {
	const opts = {
		mode: options.mode ?? "warn",
		ignore: [...DEFAULT_IGNORES, ...options.ignore ?? []]
	};
	return {
		name: INTEGRATION_NAME$6,
		setup(client) {
			global.process.on("unhandledRejection", makeUnhandledPromiseHandler(client, opts));
		}
	};
});
/**
* Captures unhandled promise rejections. Use `mode` to choose between only reporting them (`'warn'`, the default),
* also exiting the process (`'strict'`), or neither (`'none'`).
*
* Without this integration, unhandled promise rejections are not captured, so only remove it if you really need to.
*/
const onUnhandledRejectionIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(_onUnhandledRejectionIntegration);
/** Extract error info safely */
function extractErrorInfo(reason) {
	if (!(0, _bugtrack_core.isObjectLike)(reason)) return {
		name: "",
		message: String(reason ?? "")
	};
	const errorLike = reason;
	return {
		name: typeof errorLike.name === "string" ? errorLike.name : "",
		message: typeof errorLike.message === "string" ? errorLike.message : String(reason)
	};
}
/** Check if a matcher matches the reason */
function isMatchingReason(matcher, errorInfo) {
	const nameMatches = matcher.name === void 0 || (0, _bugtrack_core.isMatchingPattern)(errorInfo.name, matcher.name, true);
	const messageMatches = matcher.message === void 0 || (0, _bugtrack_core.isMatchingPattern)(errorInfo.message, matcher.message);
	return nameMatches && messageMatches;
}
/** Match helper */
function matchesIgnore(list, reason) {
	const errorInfo = extractErrorInfo(reason);
	return list.some((matcher) => isMatchingReason(matcher, errorInfo));
}
/** Core handler */
function makeUnhandledPromiseHandler(client, options) {
	return function sendUnhandledPromise(reason, _promise) {
		if ((0, _bugtrack_core.getClient)() !== client) return;
		if (matchesIgnore(options.ignore ?? [], reason)) return;
		const level = options.mode === "strict" ? "fatal" : "error";
		const activeSpanForError = (0, _bugtrack_core.isObjectLike)(reason) ? reason._bugtrack_active_span : void 0;
		(activeSpanForError ? (fn) => (0, _bugtrack_core.withActiveSpan)(activeSpanForError, fn) : (fn) => fn())(() => {
			(0, _bugtrack_core.captureException)(reason, {
				originalException: reason,
				captureContext: {
					extra: { unhandledPromiseRejection: true },
					level
				},
				mechanism: {
					handled: false,
					type: "auto.node.onunhandledrejection"
				}
			});
		});
		handleRejection(reason, options.mode);
	};
}
/**
* Handler for `mode` option
*/
function handleRejection(reason, mode) {
	const rejectionWarning = "This error originated either by throwing inside of an async function without a catch block, or by rejecting a promise which was not handled with .catch(). The promise rejected with the reason:";
	if (mode === "warn") (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn(rejectionWarning);
		console.error((0, _bugtrack_core.isObjectLike)(reason) && "stack" in reason ? reason.stack : reason);
	});
	else if (mode === "strict") {
		if (!((0, _bugtrack_core.isObjectLike)(reason) && "stack" in reason)) (0, _bugtrack_core.consoleSandbox)(() => {
			console.warn(rejectionWarning);
		});
		logAndExitProcess(reason);
	}
}
// src/integrations/processSession.ts
const INTEGRATION_NAME$5 = "ProcessSession";
/**
* Records a session for the whole process to track release health. This is mainly useful for apps that don't handle
* requests, such as CLIs or workers. In apps that handle requests, request-based sessions take over.
*/
const processSessionIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(() => {
	return {
		name: INTEGRATION_NAME$5,
		setup(client) {
			(0, _bugtrack_core.startSession)();
			const processIsolationScope = (0, _bugtrack_core.getIsolationScope)();
			process.on("beforeExit", () => {
				if ((0, _bugtrack_core.getIsolationScope)().getSession()?.status === "ok") (0, _bugtrack_core.endSession)();
			});
			const unsubscribe = client.on("startRequestSession", () => {
				unsubscribe();
				const session = processIsolationScope.getSession();
				if (!session) return;
				if (!session.init && session.status === "ok") {
					(0, _bugtrack_core.closeSession)(session);
					client.captureSession(session);
				}
				processIsolationScope.setSession();
			});
		}
	};
});
// src/integrations/spotlight.ts
const INTEGRATION_NAME$4 = "Spotlight";
const _spotlightIntegration = ((options = {}) => {
	const _options = { sidecarUrl: options.sidecarUrl || "http://localhost:8969/stream" };
	return {
		name: INTEGRATION_NAME$4,
		setup(client) {
			try {
				if (process.env.NODE_ENV && process.env.NODE_ENV !== "development") _bugtrack_core.debug.warn("[Spotlight] It seems you're not in dev mode. Do you really want to have Spotlight enabled?");
			} catch {}
			connectToSpotlight(client, _options);
		}
	};
});
/**
* Use this integration to send errors and transactions to Spotlight.
*
* Learn more about spotlight at https://spotlightjs.com
*/
const spotlightIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(_spotlightIntegration);
function connectToSpotlight(client, options) {
	const spotlightUrl = parseSidecarUrl(options.sidecarUrl);
	if (!spotlightUrl) return;
	let failedRequests = 0;
	client.on("beforeEnvelope", (envelope) => {
		if (failedRequests > 3) {
			_bugtrack_core.debug.warn("[Spotlight] Disabled BugTrack -> Spotlight integration due to too many failed requests");
			return;
		}
		const serializedEnvelope = (0, _bugtrack_core.serializeEnvelope)(envelope);
		(0, _bugtrack_core.suppressTracing)(() => {
			const req = node_http.request({
				method: "POST",
				path: spotlightUrl.pathname,
				hostname: spotlightUrl.hostname,
				port: spotlightUrl.port,
				headers: { "Content-Type": "application/x-bugtrack-envelope" }
			}, (res) => {
				if (res.statusCode && res.statusCode >= 200 && res.statusCode < 400) failedRequests = 0;
				res.on("data", () => {});
				res.on("end", () => {});
				res.setEncoding("utf8");
			});
			req.on("error", () => {
				failedRequests++;
				_bugtrack_core.debug.warn("[Spotlight] Failed to send envelope to Spotlight Sidecar");
			});
			req.write(serializedEnvelope);
			req.end();
		});
	});
}
function parseSidecarUrl(url) {
	try {
		return new URL(`${url}`);
	} catch {
		_bugtrack_core.debug.warn(`[Spotlight] Invalid sidecar URL: ${url}`);
		return;
	}
}
// src/integrations/systemError.ts
const INTEGRATION_NAME$3 = "NodeSystemError";
function isSystemError(error) {
	if (!(error instanceof Error)) return false;
	if (!("errno" in error) || typeof error.errno !== "number") return false;
	if (typeof node_util.getSystemErrorMap !== "function") return false;
	return node_util.getSystemErrorMap().has(error.errno);
}
/**
* Adds the details of Node.js system errors (such as `ECONNREFUSED`), like the error code and syscall, to events.
*/
const systemErrorIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((options = {}) => {
	return {
		name: INTEGRATION_NAME$3,
		processEvent: (event, hint, client) => {
			if (!isSystemError(hint.originalException)) return event;
			const error = hint.originalException;
			const errorContext = { ...error };
			if (!client.getDataCollectionOptions().userInfo && options.includePaths !== true) {
				delete errorContext.path;
				delete errorContext.dest;
			}
			event.contexts = {
				...event.contexts,
				node_system_error: errorContext
			};
			for (const exception of event.exception?.values || []) if (exception.value) {
				if (error.path && exception.value.includes(error.path)) exception.value = exception.value.replace(`'${error.path}'`, "").trim();
				if (error.dest && exception.value.includes(error.dest)) exception.value = exception.value.replace(`'${error.dest}'`, "").trim();
			}
			return event;
		}
	};
});
// src/integrations/workerThreads.ts
const INTEGRATION_NAME$2 = "WorkerThreads";
/**
* Capture events and errors of worker threads.
* For child process events, use `childProcessIntegration()` instead.
*/
const workerThreadsIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(() => {
	return {
		name: INTEGRATION_NAME$2,
		setup() {
			(0, _bugtrack_server_utils.subscribeDiagnosticsChannel)("worker_threads", (event) => {
				if ((0, _bugtrack_core.isObjectLike)(event) && "worker" in event) captureWorkerThreadEvents(event.worker);
			});
		}
	};
});
function captureWorkerThreadEvents(worker) {
	let threadId;
	worker.on("online", () => {
		threadId = worker.threadId;
	}).on("error", (error) => {
		(0, _bugtrack_core.captureException)(error, { mechanism: {
			type: "auto.node.worker_threads",
			handled: false,
			data: threadId !== void 0 ? { threadId: String(threadId) } : void 0
		} });
	});
}
// src/proxy/helpers.ts
/**
* This code was originally forked from https://github.com/TooTallNate/proxy-agents/tree/b133295fd16f6475578b6b15bd9b4e33ecb0d0b7
* With the following LICENSE:
*
* (The MIT License)
*
* Copyright (c) 2013 Nathan Rajlich <nathan@tootallnate.net>*
*
* Permission is hereby granted, free of charge, to any person obtaining
* a copy of this software and associated documentation files (the
* 'Software'), to deal in the Software without restriction, including
* without limitation the rights to use, copy, modify, merge, publish,
* distribute, sublicense, and/or sell copies of the Software, and to
* permit persons to whom the Software is furnished to do so, subject to
* the following conditions:*
*
* The above copyright notice and this permission notice shall be
* included in all copies or substantial portions of the Software.*
*
* THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND,
* EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
* MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
* IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
* CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
* TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
* SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
// src/proxy/base.ts
/**
* This code was originally forked from https://github.com/TooTallNate/proxy-agents/tree/b133295fd16f6475578b6b15bd9b4e33ecb0d0b7
* With the following LICENSE:
*
* (The MIT License)
*
* Copyright (c) 2013 Nathan Rajlich <nathan@tootallnate.net>*
*
* Permission is hereby granted, free of charge, to any person obtaining
* a copy of this software and associated documentation files (the
* 'Software'), to deal in the Software without restriction, including
* without limitation the rights to use, copy, modify, merge, publish,
* distribute, sublicense, and/or sell copies of the Software, and to
* permit persons to whom the Software is furnished to do so, subject to
* the following conditions:*
*
* The above copyright notice and this permission notice shall be
* included in all copies or substantial portions of the Software.*
*
* THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND,
* EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
* MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
* IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
* CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
* TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
* SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
const INTERNAL = Symbol("AgentBaseInternalState");
var Agent = class extends node_http.Agent {
	constructor(opts) {
		super(opts);
		this[INTERNAL] = {};
	}
	/**
	* Determine whether this is an `http` or `https` request.
	*/
	isSecureEndpoint(options) {
		if (options) {
			if (typeof options.secureEndpoint === "boolean") return options.secureEndpoint;
			if (typeof options.protocol === "string") return options.protocol === "https:";
		}
		const { stack } = /* @__PURE__ */ new Error();
		if (typeof stack !== "string") return false;
		return stack.split("\n").some((l) => l.indexOf("(https.js:") !== -1 || l.indexOf("node:https:") !== -1);
	}
	createSocket(req, options, cb) {
		const connectOpts = {
			...options,
			secureEndpoint: this.isSecureEndpoint(options)
		};
		Promise.resolve().then(() => this.connect(req, connectOpts)).then((socket) => {
			if (socket instanceof node_http.Agent) return socket.addRequest(req, connectOpts);
			this[INTERNAL].currentSocket = socket;
			super.createSocket(req, options, cb);
		}, cb);
	}
	createConnection() {
		const socket = this[INTERNAL].currentSocket;
		this[INTERNAL].currentSocket = void 0;
		if (!socket) throw new Error("No socket was returned in the `connect()` function");
		return socket;
	}
	get defaultPort() {
		return this[INTERNAL].defaultPort ?? (this.protocol === "https:" ? 443 : 80);
	}
	set defaultPort(v) {
		if (this[INTERNAL]) this[INTERNAL].defaultPort = v;
	}
	get protocol() {
		return this[INTERNAL].protocol ?? (this.isSecureEndpoint() ? "https:" : "http:");
	}
	set protocol(v) {
		if (this[INTERNAL]) this[INTERNAL].protocol = v;
	}
};
// src/proxy/parse-proxy-response.ts
function debugLog$1(...args) {
	_bugtrack_core.debug.log("[https-proxy-agent:parse-proxy-response]", ...args);
}
function parseProxyResponse(socket) {
	return new Promise((resolve, reject) => {
		let buffersLength = 0;
		const buffers = [];
		function read() {
			const b = socket.read();
			if (b) ondata(b);
			else socket.once("readable", read);
		}
		function cleanup() {
			socket.removeListener("end", onend);
			socket.removeListener("error", onerror);
			socket.removeListener("readable", read);
		}
		function onend() {
			cleanup();
			debugLog$1("onend");
			reject(/* @__PURE__ */ new Error("Proxy connection ended before receiving CONNECT response"));
		}
		function onerror(err) {
			cleanup();
			debugLog$1("onerror %o", err);
			reject(err);
		}
		function ondata(b) {
			buffers.push(b);
			buffersLength += b.length;
			const buffered = Buffer.concat(buffers, buffersLength);
			const endOfHeaders = buffered.indexOf("\r\n\r\n");
			if (endOfHeaders === -1) {
				debugLog$1("have not received end of HTTP headers yet...");
				read();
				return;
			}
			const headerParts = buffered.subarray(0, endOfHeaders).toString("ascii").split("\r\n");
			const firstLine = headerParts.shift();
			if (!firstLine) {
				socket.destroy();
				return reject(/* @__PURE__ */ new Error("No header received from proxy CONNECT response"));
			}
			const firstLineParts = firstLine.split(" ");
			const statusCode = +(firstLineParts[1] || 0);
			const statusText = firstLineParts.slice(2).join(" ");
			const headers = {};
			for (const header of headerParts) {
				if (!header) continue;
				const firstColon = header.indexOf(":");
				if (firstColon === -1) {
					socket.destroy();
					return reject(/* @__PURE__ */ new Error(`Invalid header from proxy CONNECT response: "${header}"`));
				}
				const key = header.slice(0, firstColon).toLowerCase();
				const value = header.slice(firstColon + 1).trimStart();
				const current = headers[key];
				if (typeof current === "string") headers[key] = [current, value];
				else if (Array.isArray(current)) current.push(value);
				else headers[key] = value;
			}
			debugLog$1("got proxy server response: %o %o", firstLine, headers);
			cleanup();
			resolve({
				connect: {
					statusCode,
					statusText,
					headers
				},
				buffered
			});
		}
		socket.on("error", onerror);
		socket.on("end", onend);
		read();
	});
}
// src/proxy/index.ts
function debugLog(...args) {
	_bugtrack_core.debug.log("[https-proxy-agent]", ...args);
}
/**
* The `HttpsProxyAgent` implements an HTTP Agent subclass that connects to
* the specified "HTTP(s) proxy server" in order to proxy HTTPS requests.
*
* Outgoing HTTP requests are first tunneled through the proxy server using the
* `CONNECT` HTTP request method to establish a connection to the proxy server,
* and then the proxy server connects to the destination target and issues the
* HTTP request from the proxy server.
*
* `https:` requests have their socket connection upgraded to TLS once
* the connection to the proxy server has been established.
*/
var HttpsProxyAgent = class extends Agent {
	constructor(proxy, opts) {
		super(opts);
		this.options = {};
		this.proxy = typeof proxy === "string" ? new URL(proxy) : proxy;
		this.proxyHeaders = opts?.headers ?? {};
		debugLog("Creating new HttpsProxyAgent instance: %o", this.proxy.href);
		const host = (this.proxy.hostname || this.proxy.host).replace(/^\[|\]$/g, "");
		const port = this.proxy.port ? parseInt(this.proxy.port, 10) : this.proxy.protocol === "https:" ? 443 : 80;
		this.connectOpts = {
			ALPNProtocols: ["http/1.1"],
			...opts ? omit(opts, "headers") : null,
			host,
			port
		};
	}
	/**
	* Called when the HTTP client library is creating a
	* new HTTP request.
	*/
	async connect(req, opts) {
		const { proxy } = this;
		if (!opts.host) throw new TypeError("No \"host\" provided");
		let socket;
		if (proxy.protocol === "https:") {
			debugLog("Creating `tls.Socket`: %o", this.connectOpts);
			const servername = this.connectOpts.servername || this.connectOpts.host;
			socket = node_tls.connect({
				...this.connectOpts,
				servername: servername && node_net.isIP(servername) ? void 0 : servername
			});
		} else {
			debugLog("Creating `net.Socket`: %o", this.connectOpts);
			socket = node_net.connect(this.connectOpts);
		}
		const headers = typeof this.proxyHeaders === "function" ? this.proxyHeaders() : { ...this.proxyHeaders };
		const host = node_net.isIPv6(opts.host) ? `[${opts.host}]` : opts.host;
		let payload = `CONNECT ${host}:${opts.port} HTTP/1.1\r\n`;
		if (proxy.username || proxy.password) {
			const auth = `${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`;
			headers["Proxy-Authorization"] = `Basic ${Buffer.from(auth).toString("base64")}`;
		}
		headers.Host = `${host}:${opts.port}`;
		if (!headers["Proxy-Connection"]) headers["Proxy-Connection"] = this.keepAlive ? "Keep-Alive" : "close";
		for (const name of Object.keys(headers)) payload += `${name}: ${headers[name]}\r\n`;
		const proxyResponsePromise = parseProxyResponse(socket);
		socket.write(`${payload}\r\n`);
		const { connect, buffered } = await proxyResponsePromise;
		req.emit("proxyConnect", connect);
		this.emit("proxyConnect", connect, req);
		if (connect.statusCode === 200) {
			req.once("socket", resume);
			if (opts.secureEndpoint) {
				debugLog("Upgrading socket connection to TLS");
				const servername = opts.servername || opts.host;
				return node_tls.connect({
					...omit(opts, "host", "path", "port"),
					socket,
					servername: node_net.isIP(servername) ? void 0 : servername
				});
			}
			return socket;
		}
		socket.destroy();
		const fakeSocket = new node_net.Socket({ writable: false });
		fakeSocket.readable = true;
		req.once("socket", (s) => {
			debugLog("Replaying proxy buffer for failed request");
			s.push(buffered);
			s.push(null);
		});
		return fakeSocket;
	}
};
function resume(socket) {
	socket.resume();
}
function omit(obj, ...keys) {
	const ret = {};
	let key;
	for (key in obj) if (!keys.includes(key)) ret[key] = obj[key];
	return ret;
}
// src/transports/http.ts
/**
* Gets a stream from a Uint8Array or string
* Readable.from is ideal but was added in node.js v12.3.0 and v10.17.0
*/
function streamFromBody(body) {
	return new node_stream.Readable({ read() {
		this.push(body);
		this.push(null);
	} });
}
/**
* Creates a Transport that uses native the native 'http' and 'https' modules to send events to BugTrack.
*/
function makeNodeTransport(options) {
	let urlSegments;
	try {
		urlSegments = new URL(options.url);
	} catch {
		(0, _bugtrack_core.consoleSandbox)(() => {
			console.warn("[@bugtrack/node]: Invalid dsn or tunnel option, will not send any events. The tunnel option must be a full URL when used.");
		});
		return (0, _bugtrack_core.createTransport)(options, () => Promise.resolve({}));
	}
	const nativeHttpModule = urlSegments.protocol === "https:" ? node_https : node_http;
	const agent = getHttpAgent(urlSegments, {
		proxy: options.proxy,
		keepAlive: options.keepAlive
	});
	const requestExecutor = createRequestExecutor(options, options.httpModule ?? nativeHttpModule, agent);
	return (0, _bugtrack_core.createTransport)(options, requestExecutor);
}
/**
* Returns the agent for requests to `url`: a proxy agent when a proxy applies, otherwise a plain keep-alive agent.
*
* Proxy prioritization: http => `options.proxy` | `process.env.http_proxy`
* Proxy prioritization: https => `options.proxy` | `process.env.https_proxy` | `process.env.http_proxy`
* Hosts listed in `process.env.no_proxy` are never proxied, and `options.proxy: false` disables proxying entirely.
*/
function getHttpAgent(url, options = {}) {
	const isHttps = url.protocol === "https:";
	const proxy = options.proxy === false ? void 0 : applyNoProxyOption(url, options.proxy || (isHttps ? process.env.https_proxy : void 0) || process.env.http_proxy);
	if (proxy) return new HttpsProxyAgent(proxy);
	return new (isHttps ? node_https : node_http).Agent({
		keepAlive: options.keepAlive ?? true,
		maxSockets: 30,
		timeout: 2e3
	});
}
/**
* Honors the `no_proxy` env variable with the highest priority to allow for hosts exclusion.
*
* @param transportUrl The URL the transport intends to send events to.
* @param proxy The client configured proxy.
* @returns A proxy the transport should use.
*/
function applyNoProxyOption(transportUrlSegments, proxy) {
	const { no_proxy } = process.env;
	if (no_proxy?.split(",").some((exemption) => transportUrlSegments.host.endsWith(exemption) || transportUrlSegments.hostname.endsWith(exemption))) return;
	else return proxy;
}
/**
* Creates a RequestExecutor to be used with `createTransport`.
*/
function createRequestExecutor(options, httpModule, agent) {
	return function makeRequest(request) {
		const { hostname, pathname, port, protocol, search } = new URL(request.url || options.url);
		const sendRequest = (canRetry) => new Promise((resolve, reject) => {
			(0, _bugtrack_core.suppressTracing)(() => {
				const body = streamFromBody(request.body);
				const headers = {
					"Content-Type": "application/json",
					...options.headers
				};
				const hostnameIsIPv6 = hostname.startsWith("[");
				const req = httpModule.request({
					method: "POST",
					agent,
					headers,
					hostname: hostnameIsIPv6 ? hostname.slice(1, -1) : hostname,
					path: `${pathname}${search}`,
					port,
					protocol,
					ca: options.caCerts
				}, (res) => {
					res.on("data", () => {});
					res.on("end", () => {});
					res.setEncoding("utf8");
					const retryAfterHeader = res.headers["retry-after"] ?? null;
					const rateLimitsHeader = res.headers["x-bugtrack-rate-limits"] ?? null;
					resolve({
						statusCode: res.statusCode,
						headers: {
							"retry-after": retryAfterHeader,
							"x-bugtrack-rate-limits": Array.isArray(rateLimitsHeader) ? rateLimitsHeader[0] || null : rateLimitsHeader
						}
					});
				});
				req.on("error", (error) => {
					if (canRetry && req.reusedSocket && error.code === "ECONNRESET") resolve(sendRequest(false));
					else reject(error);
				});
				body.pipe(req);
			});
		});
		return sendRequest(true);
	};
}
// src/sdk/api.ts
/**
* Returns a release dynamically from environment variables.
*/
function getBugTrackRelease(fallback) {
	if (process.env.BUGTRACK_RELEASE) return process.env.BUGTRACK_RELEASE;
	if (_bugtrack_core.GLOBAL_OBJ.BUGTRACK_RELEASE?.id) return _bugtrack_core.GLOBAL_OBJ.BUGTRACK_RELEASE.id;
	return (0, _bugtrack_core_server._INTERNAL_getReleaseFromCommitEnv)() || fallback;
}
/** Node.js stack parser */
const defaultStackParser = /* @__PURE__ */ (() => (0, _bugtrack_core.createStackParser)(/* @__PURE__ */ (0, _bugtrack_core_server.nodeStackLineParser)((0, _bugtrack_server_utils.createGetModuleFromFilename)())))();
// src/utils/entry-point.ts
/**
* Parses the process arguments to determine the app path, import paths, and require paths.
*/
function parseProcessPaths(proc) {
	const { execArgv, argv, cwd: getCwd } = proc;
	const cwd = getCwd();
	const appPath = (0, node_path.resolve)(cwd, argv[1] || "");
	const joinedArgs = execArgv.join(" ");
	return {
		appPath,
		importPaths: Array.from(joinedArgs.matchAll(/--import[ =](\S+)/g)).map((e) => (0, node_path.resolve)(cwd, e[1] || "")),
		requirePaths: Array.from(joinedArgs.matchAll(/(?:--require|-r)[ =](\S+)/g)).map((e) => (0, node_path.resolve)(cwd, e[1] || ""))
	};
}
/**
* Gets the current entry point type.
*
* `app` means this function was most likely called via the app entry point.
* `import` means this function was most likely called from an --import cli arg.
* `require` means this function was most likely called from a --require cli arg.
* `unknown` means we couldn't determine for sure.
*/
function getEntryPointType(proc = process) {
	const filenames = defaultStackParser((/* @__PURE__ */ new Error()).stack || "").map((f) => f.filename).filter(Boolean);
	const { appPath, importPaths, requirePaths } = parseProcessPaths(proc);
	const output = [];
	if (appPath && filenames.includes(appPath)) output.push("app");
	if (importPaths.some((p) => filenames.includes(p))) output.push("import");
	if (requirePaths.some((p) => filenames.includes(p))) output.push("require");
	if (output.length === 1) return output[0];
	return "unknown";
}
// src/utils/spotlight.ts
/**
* Parse the spotlight option with proper precedence:
* - `false` or explicit string from options: use as-is
* - `true`: enable spotlight, but prefer a custom URL from the env var if set
* - `undefined`: defer entirely to the env var (bool or URL)
*/
function getSpotlightConfig(optionsSpotlight) {
	if (optionsSpotlight === false) return false;
	if (typeof optionsSpotlight === "string") return optionsSpotlight;
	const envBool = (0, _bugtrack_core.envToBool)(process.env.BUGTRACK_SPOTLIGHT, { strict: true });
	const envUrl = envBool === null && process.env.BUGTRACK_SPOTLIGHT ? process.env.BUGTRACK_SPOTLIGHT : void 0;
	return optionsSpotlight === true ? envUrl ?? true : envBool ?? envUrl;
}
// src/sdk/client.ts
const DEFAULT_CLIENT_REPORT_FLUSH_INTERVAL_MS = 6e4;
/** A client for using BugTrack with Node & OpenTelemetry. */
var NodeClient = class extends _bugtrack_core_server.ServerRuntimeClient {
	constructor(options) {
		const serverName = options.includeServerName === false ? void 0 : options.serverName || global.process.env.BUGTRACK_NAME || node_os.hostname();
		const clientOptions = {
			...options,
			platform: "node",
			runtime: options.runtime || {
				name: "node",
				version: global.process.version
			},
			serverName
		};
		(0, _bugtrack_core.applySdkMetadata)(clientOptions, "node");
		_bugtrack_core.debug.log(`Initializing BugTrack: process: ${process.pid}, thread: ${worker_threads.isMainThread ? "main" : `worker-${worker_threads.threadId}`}.`);
		super(clientOptions);
		this._onExitFlushListener = () => {
			this.emit("flush");
		};
		if (serverName) this.on("beforeCaptureLog", (log) => {
			log.attributes = {
				...log.attributes,
				[_bugtrack_conventions_attributes.SERVER_ADDRESS]: serverName
			};
		});
		process.on("beforeExit", this._onExitFlushListener);
		(0, _bugtrack_core._INTERNAL_setDeferSegmentSpanCapture)(this);
		(0, _bugtrack_opentelemetry.registerPrepareSpanScope)(this);
		if ((typeof __BUGTRACK_CHANNEL_INJECTION__ === "undefined" || __BUGTRACK_CHANNEL_INJECTION__) && options.enableRuntimeChannelInjection !== false) (0, _bugtrack_server_runtime_injection_register.registerDiagnosticsChannelInjection)();
	}
	/** @inheritDoc */
	init() {
		if (this.getOptions().enableOpenTelemetrySetup) this.asyncLocalStorageLookup = (0, _bugtrack_opentelemetry.setOpenTelemetryContextAsyncContextStrategy)();
		else this.asyncLocalStorageLookup = { asyncLocalStorage: (0, _bugtrack_server_utils.setAsyncLocalStorageAsyncContextStrategy)() };
		super.init();
	}
	/** Get the OTEL tracer. */
	get tracer() {
		if (this._tracer) return this._tracer;
		const name = "@bugtrack/node";
		const version = _bugtrack_core.SDK_VERSION;
		const tracer = _opentelemetry_api.trace.getTracer(name, version);
		this._tracer = tracer;
		return tracer;
	}
	/** @inheritDoc */
	async flush(timeout) {
		await this.traceProvider?.forceFlush();
		return super.flush(timeout);
	}
	/** @inheritDoc */
	async close(timeout) {
		if (this._clientReportInterval) clearInterval(this._clientReportInterval);
		if (this._clientReportOnExitFlushListener) process.off("beforeExit", this._clientReportOnExitFlushListener);
		if (this._onExitFlushListener) process.off("beforeExit", this._onExitFlushListener);
		const allEventsSent = await super.close(timeout);
		if (this.traceProvider) await this.traceProvider.shutdown();
		return allEventsSent;
	}
	/**
	* Will start tracking client reports for this client.
	*
	* NOTICE: This method will create an interval that is periodically called and attach a `process.on('beforeExit')`
	* hook. To clean up these resources, call `.close()` when you no longer intend to use the client. Not doing so will
	* result in a memory leak.
	*/
	startClientReportTracking() {
		const clientOptions = this.getOptions();
		if (clientOptions.sendClientReports) {
			this._clientReportOnExitFlushListener = () => {
				this._flushOutcomes();
			};
			this._clientReportInterval = setInterval(() => {
				DEBUG_BUILD && _bugtrack_core.debug.log("Flushing client reports based on interval.");
				this._flushOutcomes();
			}, clientOptions.clientReportFlushInterval ?? DEFAULT_CLIENT_REPORT_FLUSH_INTERVAL_MS).unref();
			process.on("beforeExit", this._clientReportOnExitFlushListener);
		}
	}
	/** @inheritDoc */
	_setupIntegrations() {
		(0, _bugtrack_core._INTERNAL_clearAiProviderSkips)();
		super._setupIntegrations();
	}
};
// src/otel/logger.ts
/**
* Setup the OTEL logger to use our own debug logger.
*/
function setupOpenTelemetryLogger() {
	_opentelemetry_api.diag.disable();
	_opentelemetry_api.diag.setLogger({
		error: _bugtrack_core.debug.error,
		warn: _bugtrack_core.debug.warn,
		info: _bugtrack_core.debug.log,
		debug: _bugtrack_core.debug.log,
		verbose: _bugtrack_core.debug.log
	}, _opentelemetry_api.DiagLogLevel.DEBUG);
}
// src/sdk/initOtel.ts
const OTEL_API_GLOBAL_KEY = Symbol.for("opentelemetry.js.api.1");
const otelGlobal = globalThis;
/**
* Registers the given tracer provider as the global tracer provider, recreating the OpenTelemetry
* API registry when it pre-exists with a different `@opentelemetry/api` version.
*
* Some host runtimes (e.g. Neon Functions) pre-create the registry with their own API version.
* `registerGlobal` requires an exact version match, so every registration through the SDK's copy
* of `@opentelemetry/api` is rejected and tracing is silently disabled
* (https://github.com/bugtrack/bugtrack-javascript/issues/22338). This case is identified by a
* failed registration with an empty `trace` slot: `registerGlobal` checks the slot before the
* version, so an empty slot means the version gate rejected us and recreating the registry
* clobbers no other tracer provider. If the slot is occupied (another provider registered first,
* e.g. a second `BugTrack.init()` call), the registry is left untouched and registration fails.
*
* Slots BugTrack does not claim itself (e.g. `diag`, `metrics`) are carried over into the recreated
* registry: reads resolve via a semver-compatibility check rather than the exact-match write gate,
* so they keep working for the copy that registered them. `propagation` and `context` are not
* carried over because BugTrack registers its own right after this.
*/
function registerGlobalTracerProvider(provider) {
	if (_opentelemetry_api.trace.setGlobalTracerProvider(provider)) return true;
	const registry = otelGlobal[OTEL_API_GLOBAL_KEY];
	if (registry && !registry.trace) {
		DEBUG_BUILD && _bugtrack_core.debug.warn("Replaced a pre-existing OpenTelemetry API registry that was created by a different @opentelemetry/api version and would have blocked tracing. If you want to manage OpenTelemetry yourself, set `enableOpenTelemetrySetup: false` in `BugTrack.init()`.");
		otelGlobal[OTEL_API_GLOBAL_KEY] = void 0;
		if (!_opentelemetry_api.trace.setGlobalTracerProvider(provider)) return false;
		const recreatedRegistry = otelGlobal[OTEL_API_GLOBAL_KEY];
		if (recreatedRegistry) {
			const { propagation: _propagation, context: _context, ...carriedOverSlots } = registry;
			otelGlobal[OTEL_API_GLOBAL_KEY] = {
				...carriedOverSlots,
				...recreatedRegistry
			};
		}
		return true;
	}
	return false;
}
/**
* Registers BugTrack's context manager if the registry has none.
*
* `client.init()` already registers one, but through the `@opentelemetry/api` copy of
* `@bugtrack/opentelemetry`. That registration is rejected if the registry has a different version, and
* lost if `registerGlobalTracerProvider` recreates the registry. Without a context manager, scopes are
* never forked: spans don't nest, and `suppressTracing` stays on for the whole process.
*/
function ensureGlobalContextManager(client) {
	const lookup = client.asyncLocalStorageLookup;
	if (lookup?.contextSymbol && !otelGlobal[OTEL_API_GLOBAL_KEY]?.context) _opentelemetry_api.context.setGlobalContextManager(new _bugtrack_opentelemetry.BugTrackAsyncLocalStorageContextManager(lookup.asyncLocalStorage));
}
/**
* Initialize OpenTelemetry for Node.
*/
function initOpenTelemetry(client) {
	if (client.getOptions().debug) setupOpenTelemetryLogger();
	client.traceProvider = setupOtel(client);
}
function setupOtel(client) {
	const provider = new _bugtrack_opentelemetry.BugTrackTracerProvider();
	if (!registerGlobalTracerProvider(provider)) {
		DEBUG_BUILD && _bugtrack_core.debug.warn("Could not register BugTrackTracerProvider because another OpenTelemetry tracer provider is already registered.");
		return;
	}
	ensureGlobalContextManager(client);
	_opentelemetry_api.propagation.setGlobalPropagator(new _bugtrack_opentelemetry.BugTrackPropagator());
	return provider;
}
// src/sdk/vercel.ts
const HTTP_ON_SERVER_RESPONSE_FINISH = "http.server.response.finish";
const REQUEST_END_TIMEOUT_MS = 2e3;
let keepAliveClient;
/**
* Keeps Vercel Node.js functions alive until the SDK has sent the telemetry of each request.
*
* Vercel can suspend a function as soon as the response is sent, so buffered events, spans, logs and metrics
* (and the timers that flush them) arrive late or never. When a response
* finishes, we register one `waitUntil` that waits for the response to close and the request's root span to
* end (2 seconds at most), and then flushes the client.
*/
function setupVercelKeepAlive(client) {
	const isRegistered = !!keepAliveClient;
	keepAliveClient = client;
	if (isRegistered) return;
	process.on("SIGTERM", async () => {
		await keepAliveClient?.flush(200);
	});
	(0, _bugtrack_server_utils.subscribeDiagnosticsChannel)(HTTP_ON_SERVER_RESPONSE_FINISH, (message) => {
		const { response } = message;
		const requestContext = _bugtrack_core.GLOBAL_OBJ[Symbol.for("@vercel/request-context")]?.get?.();
		const client = keepAliveClient;
		if (!client || !response || !requestContext?.waitUntil) return;
		const activeSpan = (0, _bugtrack_core.getActiveSpan)();
		const rootSpan = activeSpan && (0, _bugtrack_core.getRootSpan)(activeSpan);
		requestContext.waitUntil(waitForRequestEnd(client, response, rootSpan, REQUEST_END_TIMEOUT_MS).then(() => client.flush(2e3)));
	});
}
function waitForRequestEnd(client, response, rootSpan, timeout) {
	return new Promise((resolve) => {
		let responseClosed = false;
		let rootSpanEnded = !rootSpan || !willReportSpanEnd(rootSpan);
		const done = () => {
			clearTimeout(timer);
			unsubscribe();
			resolve();
		};
		const doneIfRequestEnded = () => {
			if (responseClosed && rootSpanEnded) done();
		};
		const timer = (0, _bugtrack_core_server._INTERNAL_safeUnref)(setTimeout(done, timeout));
		const unsubscribe = client.on("spanEnd", (span) => {
			if (span === rootSpan) {
				rootSpanEnded = true;
				doneIfRequestEnded();
			}
		});
		response.once("close", () => {
			responseClosed = true;
			doneIfRequestEnded();
		});
	});
}
function willReportSpanEnd(span) {
	return !(span instanceof _bugtrack_core.BugTrackNonRecordingSpan) && !(0, _bugtrack_core.spanToJSON)(span).end_timestamp;
}
// src/sdk/index.ts
/**
* Get the base default integrations shared by all Node SDK default-integration sets.
*/
function getBaseDefaultIntegrations() {
	return [
		(0, _bugtrack_core.eventFiltersIntegration)(),
		(0, _bugtrack_core.functionToStringIntegration)(),
		(0, _bugtrack_core.linkedErrorsIntegration)(),
		(0, _bugtrack_core.dedupeIntegration)(),
		(0, _bugtrack_core.requestDataIntegration)(),
		systemErrorIntegration(),
		(0, _bugtrack_core.conversationIdIntegration)(),
		consoleIntegration(),
		httpIntegration(),
		nativeNodeFetchIntegration(),
		onUncaughtExceptionIntegration(),
		onUnhandledRejectionIntegration(),
		contextLinesIntegration(),
		localVariablesIntegration(),
		awsLambdaWebIntegration(),
		nodeContextIntegration(),
		childProcessIntegration(),
		workerThreadsIntegration(),
		processSessionIntegration(),
		modulesIntegration(),
		...(0, _bugtrack_server_utils.getErrorIntegrations)()
	];
}
/**
* Get default integrations, excluding performance.
*/
function getDefaultIntegrationsWithoutPerformance() {
	return getBaseDefaultIntegrations();
}
/** Get the default integrations for the Node SDK. */
function getDefaultIntegrations(options) {
	return [...getDefaultIntegrationsWithoutPerformance(), ...(0, _bugtrack_core.hasSpansEnabled)(options) ? (0, _bugtrack_server_utils.getTracingIntegrations)() : []];
}
/**
* Initialize BugTrack for Node.
*/
function init(options = {}) {
	return _init(options, getDefaultIntegrations);
}
/**
* Initialize BugTrack for Node, without any integrations added by default.
*/
function initWithoutDefaultIntegrations(options = {}) {
	return _init(options, () => []);
}
/**
* Internal initialization function.
*/
function _init(userOptions = {}, getDefaultIntegrationsImpl) {
	if (!node_worker_threads.isMainThread && !node_worker_threads.parentPort) return;
	if (getEntryPointType() === "require") (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("[BugTrack] Initializing the SDK via the Node `--require` flag is no longer supported, because Node re-runs `--require` preloads on its module loader thread. Use `--import` instead: `node --import ./instrument.js app.js`");
	});
	const options = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(userOptions);
	(0, _bugtrack_core.applySdkMetadata)(options, "node");
	if ((0, _bugtrack_core.envToBool)(options.debug ?? process.env.BUGTRACK_DEBUG)) {
		if (DEBUG_BUILD) _bugtrack_core.debug.enable();
		else (0, _bugtrack_core.consoleSandbox)(() => {
			console.warn("[BugTrack] Cannot initialize SDK with `debug` option using a non-debug bundle.");
		});
	}
	const optionsWithResolvedTracing = {
		...options,
		tracesSampleRate: getTracesSampleRate(options.tracesSampleRate)
	};
	const defaultIntegrations = options.defaultIntegrations ?? getDefaultIntegrationsImpl(optionsWithResolvedTracing);
	const clientOptions = getClientOptions({
		...options,
		defaultIntegrations
	}, getDefaultIntegrationsImpl);
	(0, _bugtrack_core.warnIfClientIsActive)();
	(0, _bugtrack_core.getCurrentScope)().update(clientOptions.initialScope);
	if (clientOptions.spotlight && !clientOptions.integrations.some(({ name }) => name === "Spotlight")) clientOptions.integrations.push(spotlightIntegration({ sidecarUrl: typeof clientOptions.spotlight === "string" ? clientOptions.spotlight : void 0 }));
	const client = new NodeClient(clientOptions);
	(0, _bugtrack_core.getCurrentScope)().setClient(client);
	client.init();
	_bugtrack_core.debug.log(`SDK initialized from CommonJS`);
	client.startClientReportTracking();
	updateScopeFromEnvVariables();
	if (process.env.VERCEL) setupVercelKeepAlive(client);
	if (clientOptions.enableOpenTelemetrySetup) initOpenTelemetry(client);
	(0, _bugtrack_server_utils.detectOrchestrionSetup)();
	return client;
}
function getClientOptions(options, getDefaultIntegrationsImpl) {
	const release = getRelease(options.release);
	const spotlight = getSpotlightConfig(options.spotlight);
	const tracesSampleRate = getTracesSampleRate(options.tracesSampleRate);
	const traceLifecycle = getTraceLifecycle(options.traceLifecycle);
	const mergedOptions = {
		...options,
		dsn: options.dsn ?? process.env.BUGTRACK_DSN ?? (0, _bugtrack_core.dsnFromBugTrackEnv)(),
		environment: options.environment ?? process.env.BUGTRACK_ENVIRONMENT,
		sendClientReports: options.sendClientReports ?? true,
		transport: options.transport ?? makeNodeTransport,
		stackParser: (0, _bugtrack_core.stackParserFromStackParserOptions)(options.stackParser || defaultStackParser),
		release,
		tracesSampleRate,
		spotlight,
		traceLifecycle,
		enableOpenTelemetrySetup: options.enableOpenTelemetrySetup ?? false,
		debug: (0, _bugtrack_core.envToBool)(options.debug ?? process.env.BUGTRACK_DEBUG)
	};
	const integrations = options.integrations;
	const defaultIntegrations = options.defaultIntegrations ?? getDefaultIntegrationsImpl(mergedOptions);
	const resolvedIntegrations = (0, _bugtrack_core.getIntegrationsToSetup)({
		defaultIntegrations,
		integrations
	});
	return {
		...mergedOptions,
		integrations: resolvedIntegrations
	};
}
function getRelease(release) {
	if (release !== void 0) return release;
	const detectedRelease = getBugTrackRelease();
	if (detectedRelease !== void 0) return detectedRelease;
}
function getTracesSampleRate(tracesSampleRate) {
	if (tracesSampleRate !== void 0) return tracesSampleRate;
	const sampleRateFromEnv = process.env.BUGTRACK_TRACES_SAMPLE_RATE;
	if (!sampleRateFromEnv) return;
	const parsed = parseFloat(sampleRateFromEnv);
	return isFinite(parsed) ? parsed : void 0;
}
function getTraceLifecycle(traceLifecycle) {
	if (traceLifecycle !== void 0) return traceLifecycle;
	const lifecycleFromEnv = process.env.BUGTRACK_TRACE_LIFECYCLE;
	if (lifecycleFromEnv === "stream" || lifecycleFromEnv === "static") return lifecycleFromEnv;
	return "stream";
}
/**
* Update scope and propagation context based on environmental variables.
*
* See https://github.com/bugtrack/rfcs/blob/main/text/0071-continue-trace-over-process-boundaries.md
* for more details.
*/
function updateScopeFromEnvVariables() {
	if ((0, _bugtrack_core.envToBool)(process.env.BUGTRACK_USE_ENVIRONMENT) !== false) {
		const bugtrackTraceEnv = process.env.BUGTRACK_TRACE;
		const baggageEnv = process.env.BUGTRACK_BAGGAGE;
		const propagationContext = (0, _bugtrack_core.propagationContextFromHeaders)(bugtrackTraceEnv, baggageEnv);
		(0, _bugtrack_core.getCurrentScope)().setPropagationContext(propagationContext);
	}
}
// src/integrations/tracing/index.ts
function getAutoPerformanceIntegrations() {
	return (0, _bugtrack_server_utils.getTracingIntegrations)();
}
// src/integrations/serveTunnel.ts
/**
* Lets your server forward the events of a browser SDK set up with `tunnel: true` to BugTrack.
*
* With this integration on the server and `tunnel: true` in the browser `init`, the browser sends its events to your
* own server instead of BugTrack, where ad-blockers can't drop them, and your server forwards them to BugTrack.
*
* Every `node:http` server answers the tunnel requests before the app sees them. To serve them from your own code
* instead, set `intercept: false` and call `handleTunnelRequestIfMatched`.
*
* By default only envelopes for the server's own DSN are forwarded.
*
* @example
* ```js
* // Server
* BugTrack.init({
*   dsn: '__DSN__',
*   integrations: [BugTrack.serveTunnelIntegration()],
* });
*
* // Browser
* BugTrack.init({
*   dsn: '__DSN__',
*   tunnel: true,
* });
* ```
*/
const serveTunnelIntegration = /* @__PURE__ */ (0, _bugtrack_server_utils.makeServeTunnelIntegration)();
// src/utils/serverTimingHeader.ts
const SERVER_TIMING_HEADER = "server-timing";
function isHttpServerResponse(response) {
	return (0, _bugtrack_core.isObjectLike)(response) && typeof response.writeHead === "function" && typeof response.getHeader === "function" && typeof response.setHeader === "function";
}
/**
* Sends the trace of the request in a `Server-Timing` header of a document response of the Node.js
* server, so the browser SDK continues it in the pageload span before any HTML arrived. Next.js
* flushes the headers with the first chunk of the document, inside the request span, so the value is
* computed then rather than when the request comes in. The hook fires for every request, also when
* incoming request spans are disabled, which the Next.js SDK does because Next.js starts the request
* span.
*/
function addServerTimingTraceHeader(client) {
	client.on("httpServerRequest", (_request, response) => {
		if (!isHttpServerResponse(response)) return;
		const writeHead = response.writeHead.bind(response);
		response.writeHead = (...args) => {
			setServerTimingTraceHeader(response, getHeaderObjectArgument(args));
			return writeHead(...args);
		};
	});
}
function getHeaderObjectArgument(args) {
	const last = args[args.length - 1];
	return args.length > 1 && (0, _bugtrack_core.isObjectLike)(last) && !Array.isArray(last) ? last : void 0;
}
function findHeaderKey(headers, name) {
	return headers && Object.keys(headers).find((key) => key.toLowerCase() === name);
}
function readHeader(response, headers, name) {
	const key = findHeaderKey(headers, name);
	const value = key ? headers?.[key] : response.getHeader(name);
	return Array.isArray(value) ? value.join(", ") : value?.toString();
}
function isDocument(response, headers) {
	return !!readHeader(response, headers, "content-type")?.toLowerCase().startsWith("text/html");
}
/**
* Adds the trace of the current context to the `Server-Timing` header of a document response that no
* shared cache may store. Next.js sends static and ISR documents with `s-maxage`, and a CDN in front of
* the server that stores them would replay the trace, and the sampling decision, of one visitor to
* everyone who gets the cached copy. An existing `bugtrack-trace` entry of the app is left alone.
*
* @internal
*/
function setServerTimingTraceHeader(response, headers) {
	try {
		if (response.headersSent || (0, _bugtrack_core.isSharedCacheable)((name) => readHeader(response, headers, name)) || !isDocument(response, headers)) return;
		const existingValue = readHeader(response, headers, SERVER_TIMING_HEADER);
		if (existingValue?.includes("bugtrack-trace")) return;
		const traceHeader = (0, _bugtrack_core.getTraceServerTimingHeader)();
		if (!traceHeader) return;
		const value = existingValue ? `${existingValue}, ${traceHeader}` : traceHeader;
		const key = findHeaderKey(headers, SERVER_TIMING_HEADER);
		if (headers && key) headers[key] = value;
		else response.setHeader("Server-Timing", value);
	} catch (e) {
		DEBUG_BUILD && _bugtrack_core.debug.warn("Failed to add the trace to the Server-Timing header", e);
	}
}
// src/logs/capture.ts
/**
* Capture a log with the given level.
*
* @param level - The level of the log.
* @param message - The message to log.
* @param attributes - Arbitrary structured data that stores information about the log - e.g., userId: 100.
*/
function captureLog(level, ...args) {
	const [messageOrMessageTemplate, paramsOrAttributes, maybeAttributesOrMetadata, maybeMetadata] = args;
	if (Array.isArray(paramsOrAttributes)) {
		const attributes = { ...maybeAttributesOrMetadata };
		attributes[_bugtrack_conventions_attributes.BUGTRACK_MESSAGE_TEMPLATE] = messageOrMessageTemplate;
		paramsOrAttributes.forEach((param, index) => {
			attributes[`bugtrack.message.parameter.${index}`] = param;
		});
		const message = (0, node_util.format)(messageOrMessageTemplate, ...paramsOrAttributes);
		(0, _bugtrack_core.captureLogEvent)({
			level,
			message,
			attributes
		}, maybeMetadata?.scope);
	} else (0, _bugtrack_core.captureLogEvent)({
		level,
		message: messageOrMessageTemplate,
		attributes: paramsOrAttributes
	}, maybeAttributesOrMetadata?.scope ?? maybeMetadata?.scope);
}
// src/logs/exports.ts
/**
* @summary Capture a log with the `trace` level.
*
* You can either pass a message and attributes or a message template, params and attributes.
*
* @example
*
* ```
* BugTrack.logger.trace('Starting database connection', {
*   database: 'users',
*   connectionId: 'conn_123'
* });
* ```
*
* @example With template strings
*
* ```
* BugTrack.logger.trace('Database connection %s established for %s',
*   ['successful', 'users'],
*   { connectionId: 'conn_123' }
* );
* ```
*/
function trace(...args) {
	captureLog("trace", ...args);
}
/**
* @summary Capture a log with the `debug` level.
*
* You can either pass a message and attributes or a message template, params and attributes.
*
* @example
*
* ```
* BugTrack.logger.debug('Cache miss for user profile', {
*   userId: 'user_123',
*   cacheKey: 'profile:user_123'
* });
* ```
*
* @example With template strings
*
* ```
* BugTrack.logger.debug('Cache %s for %s: %s',
*   ['miss', 'user profile', 'key not found'],
*   { userId: 'user_123' }
* );
* ```
*/
function debug$1(...args) {
	captureLog("debug", ...args);
}
/**
* @summary Capture a log with the `info` level.
*
* You can either pass a message and attributes or a message template, params and attributes.
*
* @example
*
* ```
* BugTrack.logger.info('User profile updated', {
*   userId: 'user_123',
*   updatedFields: ['email', 'preferences']
* });
* ```
*
* @example With template strings
*
* ```
* BugTrack.logger.info('User %s updated their %s',
*   ['John Doe', 'profile settings'],
*   { userId: 'user_123' }
* );
* ```
*/
function info(...args) {
	captureLog("info", ...args);
}
/**
* @summary Capture a log with the `warn` level.
*
* You can either pass a message and attributes or a message template, params and attributes.
*
* @example
*
* ```
* BugTrack.logger.warn('Rate limit approaching', {
*   endpoint: '/api/users',
*   currentRate: '95/100',
*   resetTime: '2024-03-20T10:00:00Z'
* });
* ```
*
* @example With template strings
*
* ```
* BugTrack.logger.warn('Rate limit %s for %s: %s',
*   ['approaching', '/api/users', '95/100 requests'],
*   { resetTime: '2024-03-20T10:00:00Z' }
* );
* ```
*/
function warn(...args) {
	captureLog("warn", ...args);
}
/**
* @summary Capture a log with the `error` level.
*
* You can either pass a message and attributes or a message template, params and attributes.
*
* @example
*
* ```
* BugTrack.logger.error('Failed to process payment', {
*   orderId: 'order_123',
*   errorCode: 'PAYMENT_FAILED',
*   amount: 99.99
* });
* ```
*
* @example With template strings
*
* ```
* BugTrack.logger.error('Payment processing failed for order %s: %s',
*   ['order_123', 'insufficient funds'],
*   { amount: 99.99 }
* );
* ```
*/
function error(...args) {
	captureLog("error", ...args);
}
/**
* @summary Capture a log with the `fatal` level.
*
* You can either pass a message and attributes or a message template, params and attributes.
*
* @example
*
* ```
* BugTrack.logger.fatal('Database connection pool exhausted', {
*   database: 'users',
*   activeConnections: 100,
*   maxConnections: 100
* });
* ```
*
* @example With template strings
*
* ```
* BugTrack.logger.fatal('Database %s: %s connections active',
*   ['connection pool exhausted', '100/100'],
*   { database: 'users' }
* );
* ```
*/
function fatal(...args) {
	captureLog("fatal", ...args);
}
/**
* The public logger API.
*
* A plain object rather than a module namespace so its methods can be spied on in tests.
*/
const logger = {
	trace,
	debug: debug$1,
	info,
	warn,
	error,
	fatal,
	fmt: _bugtrack_core.fmt
};
// src/integrations/nodeRuntimeMetrics.ts
const INTEGRATION_NAME$1 = "NodeRuntimeMetrics";
const DEFAULT_INTERVAL_MS = 3e4;
const MIN_COLLECTION_INTERVAL_MS = 1e3;
const EVENT_LOOP_DELAY_RESOLUTION_MS = 10;
/**
* Normalizes a `collectionIntervalMs` value, enforcing a minimum of 1000ms.
* - Non-finite values (NaN, Infinity): warns and falls back to `defaultInterval`.
* - Values below the minimum: warns and clamps to 1000ms.
* @internal
*/
function _INTERNAL_normalizeCollectionInterval(rawInterval, integrationName, defaultInterval) {
	if (!Number.isFinite(rawInterval)) {
		console.warn(`[BugTrack] ${integrationName}: collectionIntervalMs (${rawInterval}) is invalid. Using default of ${defaultInterval}ms.`);
		return defaultInterval;
	}
	if (rawInterval < MIN_COLLECTION_INTERVAL_MS) {
		console.warn(`[BugTrack] ${integrationName}: collectionIntervalMs (${rawInterval}) is below the minimum of ${MIN_COLLECTION_INTERVAL_MS}ms. Using minimum of ${MIN_COLLECTION_INTERVAL_MS}ms.`);
		return MIN_COLLECTION_INTERVAL_MS;
	}
	return rawInterval;
}
/**
* Automatically collects Node.js runtime metrics and emits them to BugTrack.
*
* @example
* ```ts
* BugTrack.init({
*   integrations: [
*     BugTrack.nodeRuntimeMetricsIntegration(),
*   ],
* });
* ```
*/
const nodeRuntimeMetricsIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)((options = {}) => {
	const collectionIntervalMs = _INTERNAL_normalizeCollectionInterval(options.collectionIntervalMs ?? DEFAULT_INTERVAL_MS, INTEGRATION_NAME$1, DEFAULT_INTERVAL_MS);
	const collect = {
		cpuUtilization: true,
		memHeapUsed: true,
		memHeapTotal: true,
		memRss: true,
		eventLoopDelayP50: true,
		eventLoopDelayP99: true,
		eventLoopUtilization: true,
		uptime: true,
		cpuTime: false,
		memExternal: false,
		eventLoopDelayMin: false,
		eventLoopDelayMax: false,
		eventLoopDelayMean: false,
		eventLoopDelayP90: false,
		...options.collect
	};
	const needsEventLoopDelay = collect.eventLoopDelayP99 || collect.eventLoopDelayMin || collect.eventLoopDelayMax || collect.eventLoopDelayMean || collect.eventLoopDelayP50 || collect.eventLoopDelayP90;
	const needsCpu = collect.cpuUtilization || collect.cpuTime;
	let intervalId;
	let prevCpuUsage;
	let prevElu;
	let prevFlushTime = 0;
	let eventLoopDelayHistogram;
	const resolutionNs = EVENT_LOOP_DELAY_RESOLUTION_MS * 1e6;
	const nsToS = (ns) => Math.max(0, (ns - resolutionNs) / 1e9);
	const METRIC_ATTRIBUTES = { attributes: { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.node.runtime_metrics" } };
	const METRIC_ATTRIBUTES_BYTE = {
		unit: "byte",
		attributes: { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.node.runtime_metrics" }
	};
	const METRIC_ATTRIBUTES_SECOND = {
		unit: "second",
		attributes: { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.node.runtime_metrics" }
	};
	function collectMetrics() {
		const now = (0, _bugtrack_core._INTERNAL_safeDateNow)();
		const elapsed = now - prevFlushTime;
		if (needsCpu && prevCpuUsage !== void 0) {
			const delta = process.cpuUsage(prevCpuUsage);
			if (collect.cpuTime) {
				_bugtrack_core.metrics.gauge("node.runtime.cpu.user", delta.user / 1e6, METRIC_ATTRIBUTES_SECOND);
				_bugtrack_core.metrics.gauge("node.runtime.cpu.system", delta.system / 1e6, METRIC_ATTRIBUTES_SECOND);
			}
			if (collect.cpuUtilization && elapsed > 0) _bugtrack_core.metrics.gauge("node.runtime.cpu.utilization", (delta.user + delta.system) / (elapsed * 1e3), METRIC_ATTRIBUTES);
			prevCpuUsage = process.cpuUsage();
		}
		if (collect.memRss || collect.memHeapUsed || collect.memHeapTotal || collect.memExternal) {
			const mem = process.memoryUsage();
			if (collect.memRss) _bugtrack_core.metrics.gauge("node.runtime.mem.rss", mem.rss, METRIC_ATTRIBUTES_BYTE);
			if (collect.memHeapUsed) _bugtrack_core.metrics.gauge("node.runtime.mem.heap_used", mem.heapUsed, METRIC_ATTRIBUTES_BYTE);
			if (collect.memHeapTotal) _bugtrack_core.metrics.gauge("node.runtime.mem.heap_total", mem.heapTotal, METRIC_ATTRIBUTES_BYTE);
			if (collect.memExternal) {
				_bugtrack_core.metrics.gauge("node.runtime.mem.external", mem.external, METRIC_ATTRIBUTES_BYTE);
				_bugtrack_core.metrics.gauge("node.runtime.mem.array_buffers", mem.arrayBuffers, METRIC_ATTRIBUTES_BYTE);
			}
		}
		if (needsEventLoopDelay && eventLoopDelayHistogram) {
			if (collect.eventLoopDelayMin) _bugtrack_core.metrics.gauge("node.runtime.event_loop.delay.min", nsToS(eventLoopDelayHistogram.min), METRIC_ATTRIBUTES_SECOND);
			if (collect.eventLoopDelayMax) _bugtrack_core.metrics.gauge("node.runtime.event_loop.delay.max", nsToS(eventLoopDelayHistogram.max), METRIC_ATTRIBUTES_SECOND);
			if (collect.eventLoopDelayMean) _bugtrack_core.metrics.gauge("node.runtime.event_loop.delay.mean", nsToS(eventLoopDelayHistogram.mean), METRIC_ATTRIBUTES_SECOND);
			if (collect.eventLoopDelayP50) _bugtrack_core.metrics.gauge("node.runtime.event_loop.delay.p50", nsToS(eventLoopDelayHistogram.percentile(50)), METRIC_ATTRIBUTES_SECOND);
			if (collect.eventLoopDelayP90) _bugtrack_core.metrics.gauge("node.runtime.event_loop.delay.p90", nsToS(eventLoopDelayHistogram.percentile(90)), METRIC_ATTRIBUTES_SECOND);
			if (collect.eventLoopDelayP99) _bugtrack_core.metrics.gauge("node.runtime.event_loop.delay.p99", nsToS(eventLoopDelayHistogram.percentile(99)), METRIC_ATTRIBUTES_SECOND);
			eventLoopDelayHistogram.reset();
		}
		if (collect.eventLoopUtilization && prevElu !== void 0) {
			const currentElu = perf_hooks.performance.eventLoopUtilization();
			const delta = perf_hooks.performance.eventLoopUtilization(currentElu, prevElu);
			_bugtrack_core.metrics.gauge("node.runtime.event_loop.utilization", delta.utilization, METRIC_ATTRIBUTES);
			prevElu = currentElu;
		}
		if (collect.uptime && elapsed > 0) _bugtrack_core.metrics.count("node.runtime.process.uptime", elapsed / 1e3, METRIC_ATTRIBUTES_SECOND);
		prevFlushTime = now;
	}
	return {
		name: INTEGRATION_NAME$1,
		setup() {
			if (needsEventLoopDelay) {
				eventLoopDelayHistogram?.disable();
				try {
					eventLoopDelayHistogram = (0, perf_hooks.monitorEventLoopDelay)({ resolution: EVENT_LOOP_DELAY_RESOLUTION_MS });
					eventLoopDelayHistogram.enable();
				} catch {
					eventLoopDelayHistogram = void 0;
				}
			}
			if (needsCpu) prevCpuUsage = process.cpuUsage();
			if (collect.eventLoopUtilization) prevElu = perf_hooks.performance.eventLoopUtilization();
			prevFlushTime = (0, _bugtrack_core._INTERNAL_safeDateNow)();
			if (intervalId) clearInterval(intervalId);
			intervalId = (0, _bugtrack_core_server._INTERNAL_safeUnref)(setInterval(collectMetrics, collectionIntervalMs));
		}
	};
});
// src/eve.ts
/**
* All-in-one BugTrack setup for an [eve](https://eve.dev) agent, wired into a single
* `agent/instrumentation/*.ts` provider file.
*
* @example
* ```ts
* // agent/instrumentation/bugtrack.ts
* import * as BugTrack from '@bugtrack/node';
* import { defineInstrumentation } from 'eve/instrumentation';
*
* export default defineInstrumentation(BugTrack.eveInstrumentation({ dsn: '__DSN__' }));
* ```
*
* It:
* - runs `BugTrack.init` with the given options at server startup (`setup`), adding {@link eveIntegration};
* - asks eve for full gen_ai results ({@link eveTracePolicy}); BugTrack filters content by `dataCollection.genAI`
*   when it builds spans. On eve 1.0.0-rc.10 to 1.13 this also sets the AI SDK's `recordInputs`/`recordOutputs` flags,
*   which apply to every AI SDK telemetry integration in the app. eve >= 1.14 needs an `otel()` policy, see below;
* - tags each turn's AI spans with a BugTrack conversation id via `turn.started` and `step.attempt.started`
*   (eve < 0.84) / `model.started` (eve >= 0.84) events — the instrumentation-provider equivalent of `eveConversationHook`. Provider event handlers
*   receive the session id on the event (`event.sessionId` / `event.scope.sessionId`), unlike hook
*   handlers, which read it from their context.
*
* eve >= 1.14 withholds message and tool content from non-public sessions outside development, unless the app allows
* it for the whole process:
*
* ```ts
* // agent/instrumentation/otel.ts
* import { otel } from 'eve/instrumentation/otel';
*
* export default otel({
*   tracePolicy: () => ({ emit: true, recordInputs: true, recordOutputs: true }),
* });
* ```
*
* This policy also applies to other telemetry destinations, AI Gateway transcripts and eve's workflow data retention.
*/
function eveInstrumentation(options = {}) {
	const { getConversationId, ...initOptions } = options;
	const setConversationIdFromSession = (sessionId) => {
		(0, _bugtrack_core.setConversationId)(getConversationId ? getConversationId({ session: { id: sessionId } }) : sessionId);
	};
	return {
		setup() {
			init({
				...initOptions,
				integrations: withEveIntegration(initOptions.integrations)
			});
		},
		tracePolicy: _bugtrack_server_utils.eveTracePolicy,
		events: {
			"turn.started": (event) => setConversationIdFromSession(event.sessionId),
			"step.attempt.started": (event) => setConversationIdFromSession(event.scope.sessionId),
			"model.started": (event) => setConversationIdFromSession(event.scope.sessionId)
		}
	};
}
function withEveIntegration(integrations) {
	const eve = (0, _bugtrack_server_utils.eveIntegration)();
	if (typeof integrations === "function") return (defaults) => [...integrations(defaults), eve];
	return [...integrations ?? [], eve];
}
// src/integrations/anr/index.ts
const base64WorkerScript = "LyohIEBidWd0cmFjay9ub2RlIDExLjI5LjAgKGxvY2FsKSB8IGh0dHBzOi8vZ2l0aHViLmNvbS9idWd0cmFjay9idWd0cmFjay1qYXZhc2NyaXB0ICovCmltcG9ydHtTZXNzaW9uIGFzIGV9ZnJvbSJub2RlOmluc3BlY3RvciI7aW1wb3J0e3BhcmVudFBvcnQgYXMgdCx3b3JrZXJEYXRhIGFzIG59ZnJvbSJub2RlOndvcmtlcl90aHJlYWRzIjtpbXBvcnR7cG9zaXggYXMgcixzZXAgYXMgaX1mcm9tIm5vZGU6cGF0aCI7aW1wb3J0KmFzIGEgZnJvbSJub2RlOm5ldCI7aW1wb3J0e1JlYWRhYmxlIGFzIG99ZnJvbSJub2RlOnN0cmVhbSI7aW1wb3J0KmFzIHMgZnJvbSJub2RlOmh0dHBzIjtpbXBvcnQqYXMgYyBmcm9tIm5vZGU6aHR0cCI7aW1wb3J0e0FnZW50IGFzIGx9ZnJvbSJub2RlOmh0dHAiO2ltcG9ydCphcyB1IGZyb20ibm9kZTp0bHMiO2NvbnN0IGQ9dHlwZW9mIF9fQlVHVFJBQ0tfREVCVUdfXz5gdWB8fF9fQlVHVFJBQ0tfREVCVUdfXyxmPWdsb2JhbFRoaXMscD1gMTEuMjkuMGA7ZnVuY3Rpb24gbSgpe3JldHVybiBoKGYpLGZ9ZnVuY3Rpb24gaChlKXtsZXQgdD1lLl9fQlVHVFJBQ0tfXz1lLl9fQlVHVFJBQ0tfX3x8e307cmV0dXJuIHQudmVyc2lvbj10LnZlcnNpb258fGAxMS4yOS4wYCx0W3BdPXRbYDExLjI5LjBgXXx8e319ZnVuY3Rpb24gZyhlLHQsbj1mKXtsZXQgcj1uLl9fQlVHVFJBQ0tfXz1uLl9fQlVHVFJBQ0tfX3x8e30saT1yW3BdPXJbYDExLjI5LjBgXXx8e307cmV0dXJuIGlbZV18fChpW2VdPXQoKSl9Y29uc3QgZWU9e307ZnVuY3Rpb24gdGUoZSl7aWYoIShgY29uc29sZWBpbiBmKSlyZXR1cm4gZSgpO2xldCB0PWYuY29uc29sZSxuPXt9LHI9T2JqZWN0LmtleXMoZWUpO3IuZm9yRWFjaChlPT57bGV0IHI9ZWVbZV07bltlXT10W2VdLHRbZV09cn0pO3RyeXtyZXR1cm4gZSgpfWZpbmFsbHl7ci5mb3JFYWNoKGU9Pnt0W2VdPW5bZV19KX19ZnVuY3Rpb24gbmUoKXt2KCkuZW5hYmxlZD0hMH1mdW5jdGlvbiByZSgpe3YoKS5lbmFibGVkPSExfWZ1bmN0aW9uIGllKCl7cmV0dXJuIHYoKS5lbmFibGVkfWZ1bmN0aW9uIGFlKC4uLmUpe18oYGxvZ2AsLi4uZSl9ZnVuY3Rpb24gb2UoLi4uZSl7Xyhgd2FybmAsLi4uZSl9ZnVuY3Rpb24gc2UoLi4uZSl7XyhgZXJyb3JgLC4uLmUpfWZ1bmN0aW9uIF8oZSwuLi50KXtkJiZpZSgpJiZ0ZSgoKT0+e2YuY29uc29sZVtlXShgQnVnVHJhY2sgTG9nZ2VyIFske2V9XTpgLC4uLnQpfSl9ZnVuY3Rpb24gdigpe3JldHVybiBkP2coYGxvZ2dlclNldHRpbmdzYCwoKT0+KHtlbmFibGVkOiExfSkpOntlbmFibGVkOiExfX1jb25zdCB5PXtlbmFibGU6bmUsZGlzYWJsZTpyZSxpc0VuYWJsZWQ6aWUsbG9nOmFlLHdhcm46b2UsZXJyb3I6c2V9LGNlPS9jYXB0dXJlTWVzc2FnZXxjYXB0dXJlRXhjZXB0aW9uLztmdW5jdGlvbiBsZShlKXtpZighZS5sZW5ndGgpcmV0dXJuW107bGV0IHQ9QXJyYXkuZnJvbShlKTtyZXR1cm4vYnVndHJhY2tXcmFwcGVkLy50ZXN0KGIodCkuZnVuY3Rpb258fGBgKSYmdC5wb3AoKSx0LnJldmVyc2UoKSxjZS50ZXN0KGIodCkuZnVuY3Rpb258fGBgKSYmKHQucG9wKCksY2UudGVzdChiKHQpLmZ1bmN0aW9ufHxgYCkmJnQucG9wKCkpLHQuc2xpY2UoMCw1MCkubWFwKGU9Pih7Li4uZSxmaWxlbmFtZTplLmZpbGVuYW1lfHxiKHQpLmZpbGVuYW1lLGZ1bmN0aW9uOmUuZnVuY3Rpb258fGA/YH0pKX1mdW5jdGlvbiBiKGUpe3JldHVybiBlW2UubGVuZ3RoLTFdfHx7fX1jb25zdCB1ZT1PYmplY3QucHJvdG90eXBlLnRvU3RyaW5nO2Z1bmN0aW9uIGRlKGUsdCl7cmV0dXJuIHVlLmNhbGwoZSk9PT1gW29iamVjdCAke3R9XWB9ZnVuY3Rpb24gZmUoZSl7cmV0dXJuIGRlKGUsYE9iamVjdGApfWZ1bmN0aW9uIHBlKGUpe3JldHVybiEhKGU/LnRoZW4mJnR5cGVvZiBlLnRoZW49PWBmdW5jdGlvbmApfWZ1bmN0aW9uIG1lKGUsdCxuKXt0cnl7T2JqZWN0LmRlZmluZVByb3BlcnR5KGUsdCx7dmFsdWU6bix3cml0YWJsZTohMCxjb25maWd1cmFibGU6ITB9KX1jYXRjaHtkJiZ5LmxvZyhgRmFpbGVkIHRvIGFkZCBub24tZW51bWVyYWJsZSBwcm9wZXJ0eSAiJHtTdHJpbmcodCl9IiB0byBvYmplY3RgLGUpfX1sZXQgeDtmdW5jdGlvbiBTKGUpe2lmKHghPT12b2lkIDApcmV0dXJuIHg/eChlKTplKCk7bGV0IHQ9U3ltYm9sLmZvcihgX19CVUdUUkFDS19TQUZFX1JBTkRPTV9JRF9XUkFQUEVSX19gKSxuPWY7cmV0dXJuIHQgaW4gbiYmdHlwZW9mIG5bdF09PWBmdW5jdGlvbmA/KHg9blt0XSx4KGUpKTooeD1udWxsLGUoKSl9ZnVuY3Rpb24gQygpe3JldHVybiBTKCgpPT5NYXRoLnJhbmRvbSgpKX1mdW5jdGlvbiB3KCl7cmV0dXJuIFMoKCk9PkRhdGUubm93KCkpfWZ1bmN0aW9uIGhlKGUsdCl7bGV0IG49dC5yZXBsYWNlKC9cXC9nLGAvYCkucmVwbGFjZSgvW3xcXHt9KClbXF1eJCsqPy5dL2csYFxcJCZgKSxyPWU7dHJ5e3I9ZGVjb2RlVVJJKGUpfWNhdGNoe31yZXR1cm4gci5yZXBsYWNlKC9cXC9nLGAvYCkucmVwbGFjZSgvd2VicGFjazpcLz8vZyxgYCkucmVwbGFjZShSZWdFeHAoYChmaWxlOi8vKT8vKiR7bn0vKmAsYGlnYCksYGFwcDovLy9gKX1mdW5jdGlvbiBnZShlLHQ9MCl7cmV0dXJuIHR5cGVvZiBlIT1gc3RyaW5nYHx8dD09PTB8fGUubGVuZ3RoPD10P2U6YCR7ZS5zbGljZSgwLHQpfS4uLmB9ZnVuY3Rpb24gX2UoKXtsZXQgZT1mO3JldHVybiBlLmNyeXB0b3x8ZS5tc0NyeXB0b31sZXQgVDtmdW5jdGlvbiB2ZSgpe3JldHVybiBDKCkqMTZ9ZnVuY3Rpb24gRShlPV9lKCkpe3RyeXtpZihlPy5yYW5kb21VVUlEKXJldHVybiBTKCgpPT5lLnJhbmRvbVVVSUQoKSkucmVwbGFjZSgvLS9nLGBgKX1jYXRjaHt9cmV0dXJuIFR8fChUPWAxMDAwMDAwMDEwMDA0MDAwODAwMDEwMDAwMDAwMDAwMGApLFQucmVwbGFjZSgvWzAxOF0vZyxlPT4oZV4odmUoKSYxNSk+PmUvNCkudG9TdHJpbmcoMTYpKX1jb25zdCBEPTFlMztmdW5jdGlvbiB5ZSgpe3JldHVybiB3KCkvRH1sZXQgTz1bXTtmdW5jdGlvbiBiZSgpe2xldHtwZXJmb3JtYW5jZTplfT1mO2lmKCFlPy5ub3d8fCFlLnRpbWVPcmlnaW4pcmV0dXJuIGU/Lm5vdyYmKE89W3tmcm9tOjAsb3JpZ2luOncoKS1TKCgpPT5lLm5vdygpKX1dKSx5ZTtsZXQgdD1lLnRpbWVPcmlnaW47Tz1be2Zyb206MCxvcmlnaW46dH1dO2xldCBuPSEwLHI9MDtyZXR1cm4oKT0+UygoKT0+e2xldCBpPWUubm93KCksYT1EYXRlLm5vdygpO3JldHVybiBNYXRoLmFicyh0K2ktYSk+MWUzJiYodD1hLWksbj9PPVt7ZnJvbTowLG9yaWdpbjp0fV06KE8ucHVzaCh7ZnJvbTpyLG9yaWdpbjp0fSksTy5sZW5ndGg+MTAwJiZPLnNwbGljZSgxLDEpKSksbj0hMSxyPWksKHQraSkvRH0pfWxldCB4ZTtmdW5jdGlvbiBTZSgpe3JldHVybih4ZT8/KHhlPWJlKCkpKSgpfWZ1bmN0aW9uIENlKGUpe2xldCB0PVNlKCksbj17c2lkOkUoKSxpbml0OiEwLHRpbWVzdGFtcDp0LHN0YXJ0ZWQ6dCxkdXJhdGlvbjowLHN0YXR1czpgb2tgLGVycm9yczowLGlnbm9yZUR1cmF0aW9uOiExLHRvSlNPTjooKT0+d2Uobil9O3JldHVybiBlJiZrKG4sZSksbn1mdW5jdGlvbiBrKGUsdD17fSl7aWYodC51c2VyJiYoIWUuaXBBZGRyZXNzJiZ0LnVzZXIuaXBfYWRkcmVzcyYmKGUuaXBBZGRyZXNzPXQudXNlci5pcF9hZGRyZXNzKSwhZS5kaWQmJiF0LmRpZCYmKGUuZGlkPXQudXNlci5pZHx8dC51c2VyLmVtYWlsfHx0LnVzZXIudXNlcm5hbWUpKSxlLnRpbWVzdGFtcD10LnRpbWVzdGFtcHx8U2UoKSx0LmFibm9ybWFsX21lY2hhbmlzbSYmKGUuYWJub3JtYWxfbWVjaGFuaXNtPXQuYWJub3JtYWxfbWVjaGFuaXNtKSx0Lmlnbm9yZUR1cmF0aW9uJiYoZS5pZ25vcmVEdXJhdGlvbj10Lmlnbm9yZUR1cmF0aW9uKSx0LnNpZCYmKGUuc2lkPXQuc2lkLmxlbmd0aD09PTMyP3Quc2lkOkUoKSksdC5pbml0IT09dm9pZCAwJiYoZS5pbml0PXQuaW5pdCksIWUuZGlkJiZ0LmRpZCYmKGUuZGlkPWAke3QuZGlkfWApLHR5cGVvZiB0LnN0YXJ0ZWQ9PWBudW1iZXJgJiYoZS5zdGFydGVkPXQuc3RhcnRlZCksZS5pZ25vcmVEdXJhdGlvbillLmR1cmF0aW9uPXZvaWQgMDtlbHNlIGlmKHR5cGVvZiB0LmR1cmF0aW9uPT1gbnVtYmVyYCllLmR1cmF0aW9uPXQuZHVyYXRpb247ZWxzZXtsZXQgdD1lLnRpbWVzdGFtcC1lLnN0YXJ0ZWQ7ZS5kdXJhdGlvbj10Pj0wP3Q6MH10LnJlbGVhc2UmJihlLnJlbGVhc2U9dC5yZWxlYXNlKSx0LmVudmlyb25tZW50JiYoZS5lbnZpcm9ubWVudD10LmVudmlyb25tZW50KSwhZS5pcEFkZHJlc3MmJnQuaXBBZGRyZXNzJiYoZS5pcEFkZHJlc3M9dC5pcEFkZHJlc3MpLCFlLnVzZXJBZ2VudCYmdC51c2VyQWdlbnQmJihlLnVzZXJBZ2VudD10LnVzZXJBZ2VudCksdHlwZW9mIHQuZXJyb3JzPT1gbnVtYmVyYCYmKGUuZXJyb3JzPXQuZXJyb3JzKSx0LnN0YXR1cyYmKGUuc3RhdHVzPXQuc3RhdHVzKX1mdW5jdGlvbiB3ZShlKXtyZXR1cm57c2lkOmAke2Uuc2lkfWAsaW5pdDplLmluaXQsc3RhcnRlZDooLyogQF9fUFVSRV9fICovIG5ldyBEYXRlKGUuc3RhcnRlZCoxZTMpKS50b0lTT1N0cmluZygpLHRpbWVzdGFtcDooLyogQF9fUFVSRV9fICovIG5ldyBEYXRlKGUudGltZXN0YW1wKjFlMykpLnRvSVNPU3RyaW5nKCksc3RhdHVzOmUuc3RhdHVzLGVycm9yczplLmVycm9ycyxkaWQ6dHlwZW9mIGUuZGlkPT1gbnVtYmVyYHx8dHlwZW9mIGUuZGlkPT1gc3RyaW5nYD9gJHtlLmRpZH1gOnZvaWQgMCxkdXJhdGlvbjplLmR1cmF0aW9uLGFibm9ybWFsX21lY2hhbmlzbTplLmFibm9ybWFsX21lY2hhbmlzbSxhdHRyczp7cmVsZWFzZTplLnJlbGVhc2UsZW52aXJvbm1lbnQ6ZS5lbnZpcm9ubWVudCxpcF9hZGRyZXNzOmUuaXBBZGRyZXNzLHVzZXJfYWdlbnQ6ZS51c2VyQWdlbnR9fX1mdW5jdGlvbiBUZShlLHQsbj0yKXtpZighdHx8dHlwZW9mIHQhPWBvYmplY3RgfHxuPD0wKXJldHVybiB0O2lmKGUmJk9iamVjdC5rZXlzKHQpLmxlbmd0aD09PTApcmV0dXJuIGU7bGV0IHI9ey4uLmV9O2ZvcihsZXQgZSBpbiB0KU9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbCh0LGUpJiYocltlXT1UZShyW2VdLHRbZV0sbi0xKSk7cmV0dXJuIHJ9ZnVuY3Rpb24gRWUoKXtyZXR1cm4gRSgpfWZ1bmN0aW9uIERlKCl7cmV0dXJuIEUoKS5zdWJzdHJpbmcoMTYpfXZhciBBPWNsYXNzIGV7Y29uc3RydWN0b3IoKXt0aGlzLng9ITEsdGhpcy53PVtdLHRoaXMuaD1bXSx0aGlzLnQ9W10sdGhpcy51PVtdLHRoaXMubD17fSx0aGlzLm89e30sdGhpcy5yPXt9LHRoaXMuYT17fSx0aGlzLm49e30sdGhpcy5kPXt9LG1lKHRoaXMsYHJlZnNgLHt9KSx0aGlzLnM9e3RyYWNlSWQ6RWUoKSxzYW1wbGVSYW5kOkMoKX19Y2xvbmUoKXtsZXQgdD1uZXcgZTtyZXR1cm4gdC50PVsuLi50aGlzLnRdLHQubz17Li4udGhpcy5vfSx0LnI9ey4uLnRoaXMucn0sdC5hPXsuLi50aGlzLmF9LHQubj17Li4udGhpcy5ufSx0aGlzLm4uZmxhZ3MmJih0Lm4uZmxhZ3M9e3ZhbHVlczpbLi4udGhpcy5uLmZsYWdzLnZhbHVlc119KSx0Lmw9dGhpcy5sLHQuXz10aGlzLl8sdC5jPXRoaXMuYyx0LlM9dGhpcy5TLHQuZz10aGlzLmcsdC5oPVsuLi50aGlzLmhdLHQudT1bLi4udGhpcy51XSx0LmQ9ey4uLnRoaXMuZH0sdC5zPXsuLi50aGlzLnN9LHQuaT10aGlzLmksdC5iPXRoaXMuYix0Lm09dGhpcy5tLHQucmVmcz17Li4udGhpcy5yZWZzfSx0fXNldENsaWVudChlKXt0aGlzLmk9ZX1zZXRMYXN0RXZlbnRJZChlKXt0aGlzLmI9ZX1nZXRDbGllbnQoKXtyZXR1cm4gdGhpcy5pfWxhc3RFdmVudElkKCl7cmV0dXJuIHRoaXMuYn1hZGRTY29wZUxpc3RlbmVyKGUpe3RoaXMudy5wdXNoKGUpfWFkZEV2ZW50UHJvY2Vzc29yKGUpe3JldHVybiB0aGlzLmgucHVzaChlKSx0aGlzfXNldFVzZXIoZSl7cmV0dXJuIHRoaXMubD1lfHx7ZW1haWw6dm9pZCAwLGlkOnZvaWQgMCxpcF9hZGRyZXNzOnZvaWQgMCx1c2VybmFtZTp2b2lkIDB9LHRoaXMuYyYmayh0aGlzLmMse3VzZXI6ZX0pLHRoaXMuZSgpLHRoaXN9Z2V0VXNlcigpe3JldHVybiB0aGlzLmx9c2V0Q29udmVyc2F0aW9uSWQoZSl7cmV0dXJuIHRoaXMubT1lfHx2b2lkIDAsdGhpcy5lKCksdGhpc31zZXRUYWdzKGUpe3JldHVybiB0aGlzLm89ey4uLnRoaXMubywuLi5lfSx0aGlzLmUoKSx0aGlzfXNldFRhZyhlLHQpe3JldHVybiB0aGlzLnNldFRhZ3Moe1tlXTp0fSl9c2V0QXR0cmlidXRlcyhlKXtyZXR1cm4gdGhpcy5yPXsuLi50aGlzLnIsLi4uZX0sdGhpcy5lKCksdGhpc31zZXRBdHRyaWJ1dGUoZSx0KXtyZXR1cm4gdGhpcy5zZXRBdHRyaWJ1dGVzKHtbZV06dH0pfXJlbW92ZUF0dHJpYnV0ZShlKXtyZXR1cm4gZSBpbiB0aGlzLnImJihkZWxldGUgdGhpcy5yW2VdLHRoaXMuZSgpKSx0aGlzfXNldEV4dHJhcyhlKXtyZXR1cm4gdGhpcy5hPXsuLi50aGlzLmEsLi4uZX0sdGhpcy5lKCksdGhpc31zZXRFeHRyYShlLHQpe3JldHVybiB0aGlzLmE9ey4uLnRoaXMuYSxbZV06dH0sdGhpcy5lKCksdGhpc31zZXRGaW5nZXJwcmludChlKXtyZXR1cm4gdGhpcy5nPWUsdGhpcy5lKCksdGhpc31zZXRMZXZlbChlKXtyZXR1cm4gdGhpcy5fPWUsdGhpcy5lKCksdGhpc31zZXRUcmFuc2FjdGlvbk5hbWUoZSl7cmV0dXJuIHRoaXMuUz1lLHRoaXMuZSgpLHRoaXN9c2V0Q29udGV4dChlLHQpe3JldHVybiB0PT09bnVsbD9kZWxldGUgdGhpcy5uW2VdOnRoaXMubltlXT10LHRoaXMuZSgpLHRoaXN9c2V0U2Vzc2lvbihlKXtyZXR1cm4gZT90aGlzLmM9ZTpkZWxldGUgdGhpcy5jLHRoaXMuZSgpLHRoaXN9Z2V0U2Vzc2lvbigpe3JldHVybiB0aGlzLmN9dXBkYXRlKHQpe2lmKCF0KXJldHVybiB0aGlzO2xldCBuPXR5cGVvZiB0PT1gZnVuY3Rpb25gP3QodGhpcyk6dCx7dGFnczpyLGF0dHJpYnV0ZXM6aSxleHRyYTphLHVzZXI6byxjb250ZXh0czpzLGxldmVsOmMsZmluZ2VycHJpbnQ6bD1bXSxwcm9wYWdhdGlvbkNvbnRleHQ6dSxjb252ZXJzYXRpb25JZDpkfT0obiBpbnN0YW5jZW9mIGU/bi5nZXRTY29wZURhdGEoKTpmZShuKT90OnZvaWQgMCl8fHt9O3JldHVybiB0aGlzLm89ey4uLnRoaXMubywuLi5yfSx0aGlzLnI9ey4uLnRoaXMuciwuLi5pfSx0aGlzLmE9ey4uLnRoaXMuYSwuLi5hfSx0aGlzLm49ey4uLnRoaXMubiwuLi5zfSxvJiZPYmplY3Qua2V5cyhvKS5sZW5ndGgmJih0aGlzLmw9byksYyYmKHRoaXMuXz1jKSxsLmxlbmd0aCYmKHRoaXMuZz1sKSx1JiYodGhpcy5zPXUpLGQmJih0aGlzLm09ZCksdGhpc31hZGRCcmVhZGNydW1iKGUsdCl7bGV0IG49dHlwZW9mIHQ9PWBudW1iZXJgP3Q6MTAwO2lmKG48PTApcmV0dXJuIHRoaXM7bGV0IHI9e3RpbWVzdGFtcDp5ZSgpLC4uLmUsbWVzc2FnZTplLm1lc3NhZ2U/Z2UoZS5tZXNzYWdlLDIwNDgpOmUubWVzc2FnZX07cmV0dXJuIHRoaXMudC5wdXNoKHIpLHRoaXMudC5sZW5ndGg+biYmKHRoaXMudD10aGlzLnQuc2xpY2UoLW4pKSx0aGlzLmUoKSx0aGlzfWdldExhc3RCcmVhZGNydW1iKCl7cmV0dXJuIHRoaXMudFt0aGlzLnQubGVuZ3RoLTFdfWNsZWFyQnJlYWRjcnVtYnMoKXtyZXR1cm4gdGhpcy50PVtdLHRoaXMuZSgpLHRoaXN9YWRkQXR0YWNobWVudChlKXtyZXR1cm4gdGhpcy51LnB1c2goZSksdGhpc31jbGVhckF0dGFjaG1lbnRzKCl7cmV0dXJuIHRoaXMudT1bXSx0aGlzfWdldFNjb3BlRGF0YSgpe3JldHVybnticmVhZGNydW1iczp0aGlzLnQsYXR0YWNobWVudHM6dGhpcy51LGNvbnRleHRzOnRoaXMubix0YWdzOnRoaXMubyxhdHRyaWJ1dGVzOnRoaXMucixleHRyYTp0aGlzLmEsdXNlcjp0aGlzLmwsbGV2ZWw6dGhpcy5fLGZpbmdlcnByaW50OnRoaXMuZ3x8W10sZXZlbnRQcm9jZXNzb3JzOnRoaXMuaCxwcm9wYWdhdGlvbkNvbnRleHQ6dGhpcy5zLHNka1Byb2Nlc3NpbmdNZXRhZGF0YTp0aGlzLmQsdHJhbnNhY3Rpb25OYW1lOnRoaXMuUyxjb252ZXJzYXRpb25JZDp0aGlzLm19fXNldFNES1Byb2Nlc3NpbmdNZXRhZGF0YShlKXtyZXR1cm4gdGhpcy5kPVRlKHRoaXMuZCxlLDIpLHRoaXN9c2V0UHJvcGFnYXRpb25Db250ZXh0KGUpe3JldHVybiB0aGlzLnM9ZSx0aGlzfWdldFByb3BhZ2F0aW9uQ29udGV4dCgpe3JldHVybiB0aGlzLnN9Y2FwdHVyZUV4Y2VwdGlvbihlLHQpe2xldCBuPXQ/LmV2ZW50X2lkfHxFKCk7aWYoIXRoaXMuaSlyZXR1cm4gZCYmeS53YXJuKGBObyBjbGllbnQgY29uZmlndXJlZCBvbiBzY29wZSAtIHdpbGwgbm90IGNhcHR1cmUgZXhjZXB0aW9uIWApLG47bGV0IHI9LyogQF9fUFVSRV9fICovIEVycm9yKGBCdWdUcmFjayBzeW50aGV0aWNFeGNlcHRpb25gKTtyZXR1cm4gdGhpcy5pLmNhcHR1cmVFeGNlcHRpb24oZSx7b3JpZ2luYWxFeGNlcHRpb246ZSxzeW50aGV0aWNFeGNlcHRpb246ciwuLi50LGV2ZW50X2lkOm59LHRoaXMpLG59Y2FwdHVyZU1lc3NhZ2UoZSx0LG4pe2xldCByPW4/LmV2ZW50X2lkfHxFKCk7aWYoIXRoaXMuaSlyZXR1cm4gZCYmeS53YXJuKGBObyBjbGllbnQgY29uZmlndXJlZCBvbiBzY29wZSAtIHdpbGwgbm90IGNhcHR1cmUgbWVzc2FnZSFgKSxyO2xldCBpPW4/LnN5bnRoZXRpY0V4Y2VwdGlvbj8/RXJyb3IoZSk7cmV0dXJuIHRoaXMuaS5jYXB0dXJlTWVzc2FnZShlLHQse29yaWdpbmFsRXhjZXB0aW9uOmUsc3ludGhldGljRXhjZXB0aW9uOmksLi4ubixldmVudF9pZDpyfSx0aGlzKSxyfWNhcHR1cmVFdmVudChlLHQpe2xldCBuPWUuZXZlbnRfaWR8fHQ/LmV2ZW50X2lkfHxFKCk7cmV0dXJuIHRoaXMuaT8odGhpcy5pLmNhcHR1cmVFdmVudChlLHsuLi50LGV2ZW50X2lkOm59LHRoaXMpLG4pOihkJiZ5Lndhcm4oYE5vIGNsaWVudCBjb25maWd1cmVkIG9uIHNjb3BlIC0gd2lsbCBub3QgY2FwdHVyZSBldmVudCFgKSxuKX1lKCl7dGhpcy54fHwodGhpcy54PSEwLHRoaXMudy5mb3JFYWNoKGU9PntlKHRoaXMpfSksdGhpcy54PSExKX19O2Z1bmN0aW9uIE9lKCl7cmV0dXJuIGcoYGRlZmF1bHRDdXJyZW50U2NvcGVgLCgpPT5uZXcgQSl9ZnVuY3Rpb24ga2UoKXtyZXR1cm4gZyhgZGVmYXVsdElzb2xhdGlvblNjb3BlYCwoKT0+bmV3IEEpfWNvbnN0IGo9YF9fQlVHVFJBQ0tfU1VQUFJFU1NfVFJBQ0lOR19fYCxNPWU9PmUgaW5zdGFuY2VvZiBQcm9taXNlJiYhZVtOXSxOPVN5bWJvbChgY2hhaW5lZCBQcm9taXNlTGlrZWApLEFlPShlLHQsbik9PntsZXQgcj1lLnRoZW4oZT0+KHQoZSksZSksZT0+e3Rocm93IG4oZSksZX0pO3JldHVybiBNKHIpJiZNKGUpP3I6amUoZSxyKX0samU9KGUsdCk9PntpZighdClyZXR1cm4gZTtsZXQgbj0hMTtmb3IobGV0IHIgaW4gZSl7aWYociBpbiB0KWNvbnRpbnVlO249ITA7bGV0IGk9ZVtyXTt0eXBlb2YgaT09YGZ1bmN0aW9uYD9PYmplY3QuZGVmaW5lUHJvcGVydHkodCxyLHt2YWx1ZTooLi4udCk9PmkuYXBwbHkoZSx0KSxlbnVtZXJhYmxlOiEwLGNvbmZpZ3VyYWJsZTohMCx3cml0YWJsZTohMH0pOnRbcl09aX1yZXR1cm4gbiYmT2JqZWN0LmFzc2lnbih0LHtbTl06ITB9KSx0fTt2YXIgTWU9Y2xhc3N7Y29uc3RydWN0b3IoZSx0KXtsZXQgbjtuPWV8fG5ldyBBO2xldCByO3I9dHx8bmV3IEEsdGhpcy5mPVt7c2NvcGU6bn1dLHRoaXMuRT1yfXdpdGhTY29wZShlKXtsZXQgdD10aGlzLkQoKSxuO3RyeXtuPWUodCl9Y2F0Y2goZSl7dGhyb3cgdGhpcy52KCksZX1yZXR1cm4gcGUobik/QWUobiwoKT0+dGhpcy52KCksKCk9PnRoaXMudigpKToodGhpcy52KCksbil9Z2V0Q2xpZW50KCl7cmV0dXJuIHRoaXMuZ2V0U3RhY2tUb3AoKS5jbGllbnR9Z2V0U2NvcGUoKXtyZXR1cm4gdGhpcy5nZXRTdGFja1RvcCgpLnNjb3BlfWdldElzb2xhdGlvblNjb3BlKCl7cmV0dXJuIHRoaXMuRX1nZXRTdGFja1RvcCgpe3JldHVybiB0aGlzLmZbdGhpcy5mLmxlbmd0aC0xXX1EKCl7bGV0IGU9dGhpcy5nZXRTY29wZSgpLmNsb25lKCk7cmV0dXJuIHRoaXMuZi5wdXNoKHtjbGllbnQ6dGhpcy5nZXRDbGllbnQoKSxzY29wZTplfSksZX12KCl7cmV0dXJuIHRoaXMuZi5sZW5ndGg8PTE/ITE6ISF0aGlzLmYucG9wKCl9fTtmdW5jdGlvbiBQKCl7bGV0IGU9aChtKCkpO3JldHVybiBlLnN0YWNrPWUuc3RhY2t8fG5ldyBNZShPZSgpLGtlKCkpfWZ1bmN0aW9uIEYoZSl7cmV0dXJuIFAoKS53aXRoU2NvcGUoZSl9ZnVuY3Rpb24gTmUoZSx0KXtsZXQgbj1QKCk7cmV0dXJuIG4ud2l0aFNjb3BlKCgpPT4obi5nZXRTdGFja1RvcCgpLnNjb3BlPWUsdChlKSkpfWZ1bmN0aW9uIEkoZSl7cmV0dXJuIFAoKS53aXRoU2NvcGUoKCk9PmUoUCgpLmdldElzb2xhdGlvblNjb3BlKCkpKX1mdW5jdGlvbiBQZSgpe3JldHVybntzdXBwcmVzc1RyYWNpbmc6RmUsd2l0aElzb2xhdGlvblNjb3BlOkksd2l0aFNjb3BlOkYsd2l0aFNldFNjb3BlOk5lLHdpdGhTZXRJc29sYXRpb25TY29wZTooZSx0KT0+SSh0KSxnZXRDdXJyZW50U2NvcGU6KCk9PlAoKS5nZXRTY29wZSgpLGdldElzb2xhdGlvblNjb3BlOigpPT5QKCkuZ2V0SXNvbGF0aW9uU2NvcGUoKX19ZnVuY3Rpb24gRmUoZSl7cmV0dXJuIEYodD0+e3Quc2V0U0RLUHJvY2Vzc2luZ01ldGFkYXRhKHtbal06ITB9KTtsZXQgbj1lKCk7cmV0dXJuIHQuc2V0U0RLUHJvY2Vzc2luZ01ldGFkYXRhKHtbal06dm9pZCAwfSksbn0pfWZ1bmN0aW9uIEwoZSl7bGV0IHQ9aChlKTtyZXR1cm4gdC5hY3M/dC5hY3M6UGUoKX1mdW5jdGlvbiBJZSguLi5lKXtsZXQgdD1MKG0oKSk7aWYoZS5sZW5ndGg9PT0yKXtsZXRbbixyXT1lO3JldHVybiBuP3Qud2l0aFNldFNjb3BlKG4scik6dC53aXRoU2NvcGUocil9cmV0dXJuIHQud2l0aFNjb3BlKGVbMF0pfWZ1bmN0aW9uIFIoZSx0PSExKXtsZXR7aG9zdDpuLHBhdGg6cixwYXNzOmkscG9ydDphLHByb2plY3RJZDpvLHByb3RvY29sOnMscHVibGljS2V5OmN9PWU7cmV0dXJuYCR7c306Ly8ke2N9JHt0JiZpP2A6JHtpfWA6YGB9QCR7bn0ke2E/YDoke2F9YDpgYH0vJHtyJiZgJHtyfS9gfSR7b31gfWZ1bmN0aW9uIExlKGUsdCl7bGV0e2ZpbmdlcnByaW50Om4sYnJlYWRjcnVtYnM6cixzZGtQcm9jZXNzaW5nTWV0YWRhdGE6aX09dDtSZShlLHQpLFZlKGUsbiksemUoZSxyKSxCZShlLGkpfWZ1bmN0aW9uIFJlKGUsdCl7bGV0e2V4dHJhOm4sdGFnczpyLHVzZXI6aSxjb250ZXh0czphLGxldmVsOm8sdHJhbnNhY3Rpb25OYW1lOnN9PXQ7T2JqZWN0LmtleXMobikubGVuZ3RoJiYoZS5leHRyYT17Li4ubiwuLi5lLmV4dHJhfSksT2JqZWN0LmtleXMocikubGVuZ3RoJiYoZS50YWdzPXsuLi5yLC4uLmUudGFnc30pLE9iamVjdC5rZXlzKGkpLmxlbmd0aCYmKGUudXNlcj17Li4uaSwuLi5lLnVzZXJ9KSxPYmplY3Qua2V5cyhhKS5sZW5ndGgmJihlLmNvbnRleHRzPXsuLi5hLC4uLmUuY29udGV4dHN9KSxvJiYoZS5sZXZlbD1vKSxzJiZlLnR5cGUhPT1gdHJhbnNhY3Rpb25gJiYoZS50cmFuc2FjdGlvbj1zKX1mdW5jdGlvbiB6ZShlLHQpe2xldCBuPVsuLi5lLmJyZWFkY3J1bWJzfHxbXSwuLi50XTtlLmJyZWFkY3J1bWJzPW4ubGVuZ3RoP246dm9pZCAwfWZ1bmN0aW9uIEJlKGUsdCl7ZS5zZGtQcm9jZXNzaW5nTWV0YWRhdGE9ey4uLmUuc2RrUHJvY2Vzc2luZ01ldGFkYXRhLC4uLnR9fWZ1bmN0aW9uIFZlKGUsdCl7ZS5maW5nZXJwcmludD1lLmZpbmdlcnByaW50P0FycmF5LmlzQXJyYXkoZS5maW5nZXJwcmludCk/ZS5maW5nZXJwcmludDpbZS5maW5nZXJwcmludF06W10sdCYmKGUuZmluZ2VycHJpbnQ9ZS5maW5nZXJwcmludC5jb25jYXQodCkpLGUuZmluZ2VycHJpbnQubGVuZ3RofHxkZWxldGUgZS5maW5nZXJwcmludH1mdW5jdGlvbiBIZShlKXtyZXR1cm4gdHlwZW9mIGU9PWBvYmplY3RgJiZ0eXBlb2YgZS51bnJlZj09YGZ1bmN0aW9uYCYmZS51bnJlZigpLGV9ZnVuY3Rpb24geihlLHQ9W10pe3JldHVybltlLHRdfWZ1bmN0aW9uIEIoZSx0KXtsZXQgbj1lWzFdO2ZvcihsZXQgZSBvZiBuKWlmKHQoZSxlWzBdLnR5cGUpKXJldHVybiEwO3JldHVybiExfWZ1bmN0aW9uIFVlKGUsdCl7cmV0dXJuIEIoZSwoZSxuKT0+dC5pbmNsdWRlcyhuKSl9Y29uc3QgV2U9e3Nlc3Npb25zOmBzZXNzaW9uYCxldmVudDpgZXJyb3JgLGNsaWVudF9yZXBvcnQ6YGludGVybmFsYCx1c2VyX3JlcG9ydDpgZGVmYXVsdGAscmVwbGF5X2V2ZW50OmByZXBsYXlgLHJlcGxheV9yZWNvcmRpbmc6YHJlcGxheWAsY2hlY2tfaW46YG1vbml0b3JgLHJhd19zZWN1cml0eTpgc2VjdXJpdHlgLGxvZzpgbG9nX2l0ZW1gLG1ldHJpYzpgdHJhY2VfbWV0cmljYH07ZnVuY3Rpb24gR2UoZSl7cmV0dXJuIGUgaW4gV2V9ZnVuY3Rpb24gS2UoZSl7cmV0dXJuIEdlKGUpP1dlW2VdOmV9ZnVuY3Rpb24gcWUoZSl7aWYoIWU/LnNkaylyZXR1cm47bGV0e25hbWU6dCx2ZXJzaW9uOm59PWUuc2RrO3JldHVybntuYW1lOnQsdmVyc2lvbjpufX1mdW5jdGlvbiBKZShlLHQsbixyKXtsZXQgaT1lLnNka1Byb2Nlc3NpbmdNZXRhZGF0YT8uZHluYW1pY1NhbXBsaW5nQ29udGV4dDtyZXR1cm57ZXZlbnRfaWQ6ZS5ldmVudF9pZCxzZW50X2F0Om5ldyBEYXRlKHcoKSkudG9JU09TdHJpbmcoKSwuLi50JiZ7c2RrOnR9LC4uLiEhbiYmciYme2RzbjpSKHIpfSwuLi5pJiZ7dHJhY2U6aX19fQovKiEgX19CVUdUUkFDS19TREtfU09VUkNFX18gKi8KZnVuY3Rpb24gWWUoZSl7bGV0IHQ9WGUoKTtyZXR1cm4gdC5zdXBwcmVzc1RyYWNpbmc/dC5zdXBwcmVzc1RyYWNpbmcoZSk6SWUodD0+KHQuc2V0U0RLUHJvY2Vzc2luZ01ldGFkYXRhKHtbal06ITB9KSxlKCkpKX1mdW5jdGlvbiBYZSgpe3JldHVybiBMKG0oKSl9ZnVuY3Rpb24gWmUoZSl7cmV0dXJuIG5ldyAkZSh0PT57dChlKX0pfWZ1bmN0aW9uIFFlKGUpe3JldHVybiBuZXcgJGUoKHQsbik9PntuKGUpfSl9dmFyICRlPWNsYXNzIGV7Y29uc3RydWN0b3IoZSl7dGhpcy5wPTAsdGhpcy55PVtdLHRoaXMuTyhlKX10aGVuKHQsbil7cmV0dXJuIG5ldyBlKChlLHIpPT57dGhpcy55LnB1c2goWyExLG49PntpZighdCllKG4pO2Vsc2UgdHJ5e2UodChuKSl9Y2F0Y2goZSl7cihlKX19LHQ9PntpZighbilyKHQpO2Vsc2UgdHJ5e2Uobih0KSl9Y2F0Y2goZSl7cihlKX19XSksdGhpcy5DKCl9KX1jYXRjaChlKXtyZXR1cm4gdGhpcy50aGVuKGU9PmUsZSl9ZmluYWxseSh0KXtyZXR1cm4gbmV3IGUoKGUsbik9PntsZXQgcixpO3JldHVybiB0aGlzLnRoZW4oZT0+e2k9ITEscj1lLHQmJnQoKX0sZT0+e2k9ITAscj1lLHQmJnQoKX0pLnRoZW4oKCk9PntpP24ocik6ZShyKX0pfSl9Qygpe2lmKHRoaXMucD09PTApcmV0dXJuO2xldCBlPXRoaXMueS5zbGljZSgpO3RoaXMueT1bXSxlLmZvckVhY2goZT0+e2VbMF18fCh0aGlzLnA9PT0xJiZlWzFdKHRoaXMuVCksdGhpcy5wPT09MiYmZVsyXSh0aGlzLlQpLGVbMF09ITApfSl9TyhlKXtsZXQgdD0oZSx0KT0+e3RoaXMucD09PTAmJihwZSh0KT90LnRoZW4obixyKToodGhpcy5wPWUsdGhpcy5UPXQsdGhpcy5DKCkpKX0sbj1lPT57dCgxLGUpfSxyPWU9Pnt0KDIsZSl9O3RyeXtlKG4scil9Y2F0Y2goZSl7cihlKX19fTtmdW5jdGlvbiBldChlLHQpe2lmKCF0KXJldHVybiBlO2xldCBuPWUuc2RrfHx7fTtyZXR1cm4gZS5zZGs9ey4uLm4sbmFtZTpuLm5hbWV8fHQubmFtZSx2ZXJzaW9uOm4udmVyc2lvbnx8dC52ZXJzaW9uLGludGVncmF0aW9uczpbLi4uZS5zZGs/LmludGVncmF0aW9uc3x8W10sLi4udC5pbnRlZ3JhdGlvbnN8fFtdXSxwYWNrYWdlczpbLi4uZS5zZGs/LnBhY2thZ2VzfHxbXSwuLi50LnBhY2thZ2VzfHxbXV0sc2V0dGluZ3M6ZS5zZGs/LnNldHRpbmdzfHx0LnNldHRpbmdzP3suLi5lLnNkaz8uc2V0dGluZ3MsLi4udC5zZXR0aW5nc306dm9pZCAwfSxlfWZ1bmN0aW9uIHR0KGUsdCxuLHIpe2xldCBpPXFlKG4pO3JldHVybiB6KHtzZW50X2F0Om5ldyBEYXRlKHcoKSkudG9JU09TdHJpbmcoKSwuLi5pJiZ7c2RrOml9LC4uLiEhciYmdCYme2RzbjpSKHQpfX0sW2BhZ2dyZWdhdGVzYGluIGU/W3t0eXBlOmBzZXNzaW9uc2B9LGVdOlt7dHlwZTpgc2Vzc2lvbmB9LGUudG9KU09OKCldXSl9ZnVuY3Rpb24gbnQoZSx0LG4scil7bGV0IGk9cWUobiksYT1lLnR5cGUmJmUudHlwZSE9PWByZXBsYXlfZXZlbnRgP2UudHlwZTpgZXZlbnRgO2V0KGUsbj8uc2RrKTtsZXQgbz1KZShlLGkscix0KTtyZXR1cm4gZGVsZXRlIGUuc2RrUHJvY2Vzc2luZ01ldGFkYXRhLHoobyxbW3t0eXBlOmF9LGVdXSl9ZnVuY3Rpb24gcnQoZSl7bGV0IHQ9ZS5wcm90b2NvbD9gJHtlLnByb3RvY29sfTpgOmBgLG49ZS5wb3J0P2A6JHtlLnBvcnR9YDpgYCxyPWUucGF0aD9gLyR7ZS5wYXRofWA6YGA7cmV0dXJuYCR7dH0vLyR7ZS5ob3N0fSR7bn0ke3J9YH1mdW5jdGlvbiBpdChlKXtyZXR1cm5gJHtydChlKX0vYXBpL3YxL2luZ2VzdC9iYXRjaGB9ZnVuY3Rpb24gYXQoZSl7cmV0dXJuYCR7cnQoZSl9L2FwaS92MS9wZXJmb3JtYW5jZS90cmFuc2FjdGlvbnNgfWZ1bmN0aW9uIG90KGUsdCxuKXtyZXR1cm4gdHx8aXQoZSl9ZnVuY3Rpb24gc3QoZSl7bGV0IHQ9eyJDb250ZW50LVR5cGUiOmBhcHBsaWNhdGlvbi9qc29uYH07cmV0dXJuIGUmJih0W2BYLUJ1Z1RyYWNrLUtleWBdPWUpLHR9ZnVuY3Rpb24gY3QoZSl7bGV0IHQ9KGV8fGBgKS5yZXBsYWNlKC8tL2csYGApLnRvTG93ZXJDYXNlKCk7cmV0dXJuL15bMC05YS1mXXszMn0kLy50ZXN0KHQpP2Ake3Quc2xpY2UoMCw4KX0tJHt0LnNsaWNlKDgsMTIpfS0ke3Quc2xpY2UoMTIsMTYpfS0ke3Quc2xpY2UoMTYsMjApfS0ke3Quc2xpY2UoMjApfWA6ZSYmL15bMC05YS1mXXs4fS1bMC05YS1mXXs0fS1bMS01XVswLTlhLWZdezN9LVs4OWFiXVswLTlhLWZdezN9LVswLTlhLWZdezEyfSQvaS50ZXN0KGUpP2UudG9Mb3dlckNhc2UoKTpsdCgpfWZ1bmN0aW9uIGx0KCl7bGV0IGU9LyogQF9fUFVSRV9fICovIG5ldyBVaW50OEFycmF5KDE2KTtpZih0eXBlb2YgY3J5cHRvPGB1YCYmY3J5cHRvLmdldFJhbmRvbVZhbHVlcyljcnlwdG8uZ2V0UmFuZG9tVmFsdWVzKGUpO2Vsc2UgZm9yKGxldCB0PTA7dDxlLmxlbmd0aDt0KyspZVt0XT1NYXRoLmZsb29yKE1hdGgucmFuZG9tKCkqMjU2KTtlWzZdPShlWzZdPz8wKSYxNXw2NCxlWzhdPShlWzhdPz8wKSY2M3wxMjg7bGV0IHQ9QXJyYXkuZnJvbShlLGU9PmUudG9TdHJpbmcoMTYpLnBhZFN0YXJ0KDIsYDBgKSkuam9pbihgYCk7cmV0dXJuYCR7dC5zbGljZSgwLDgpfS0ke3Quc2xpY2UoOCwxMil9LSR7dC5zbGljZSgxMiwxNil9LSR7dC5zbGljZSgxNiwyMCl9LSR7dC5zbGljZSgyMCl9YH1mdW5jdGlvbiBWKGUpe2lmKHR5cGVvZiBlPT1gbnVtYmVyYCYmTnVtYmVyLmlzRmluaXRlKGUpKXJldHVybigvKiBAX19QVVJFX18gKi8gbmV3IERhdGUoZSoxZTMpKS50b0lTT1N0cmluZygpfWZ1bmN0aW9uIHV0KGUsdCl7aWYodHlwZW9mIGU9PWBudW1iZXJgJiZ0eXBlb2YgdD09YG51bWJlcmApcmV0dXJuIE1hdGgubWF4KDAsTWF0aC5yb3VuZCgodC1lKSoxZTMpKX1mdW5jdGlvbiBkdChlKXtpZihlPy5sZW5ndGgpcmV0dXJuWy4uLmVdLnJldmVyc2UoKS5tYXAoZT0+KHtmaWxlbmFtZTplLmZpbGVuYW1lfHxlLmFic19wYXRofHxgYCxmdW5jdGlvbjplLmZ1bmN0aW9ufHxgYCxtb2R1bGU6ZS5tb2R1bGV8fGBgLGxpbmVubzplLmxpbmVub3x8MCxjb2xubzplLmNvbG5vfHwwLGFic19wYXRoOmUuYWJzX3BhdGh8fGBgLGNvbnRleHRfbGluZTplLmNvbnRleHRfbGluZXx8YGAscHJlX2NvbnRleHQ6ZS5wcmVfY29udGV4dCxwb3N0X2NvbnRleHQ6ZS5wb3N0X2NvbnRleHQsaW5fYXBwOmUuaW5fYXBwfSkpfWZ1bmN0aW9uIGZ0KGUpe3JldHVybiBlLm1lc3NhZ2V8fGUubG9nZW50cnk/Lm1lc3NhZ2V8fGUuZXhjZXB0aW9uPy52YWx1ZXM/LltlLmV4Y2VwdGlvbi52YWx1ZXMubGVuZ3RoLTFdPy52YWx1ZXx8ZS50cmFuc2FjdGlvbnx8YEVycm9yYH1mdW5jdGlvbiBwdChlKXtsZXQgdD1lLmV4Y2VwdGlvbj8udmFsdWVzLG49dD8ubGVuZ3RoP3RbdC5sZW5ndGgtMV06dm9pZCAwLHI9bj8uc3RhY2t0cmFjZT8uZnJhbWVzfHxlLnRocmVhZHM/LnZhbHVlcz8uWzBdPy5zdGFja3RyYWNlPy5mcmFtZXMsaT1yPy5sZW5ndGg/cltyLmxlbmd0aC0xXTp2b2lkIDAsYT1lLmNvbnRleHRzPy50cmFjZTtyZXR1cm57ZXZlbnRfaWQ6Y3QoZS5ldmVudF9pZCksbGV2ZWw6ZS5sZXZlbHx8YGVycm9yYCxlbnZpcm9ubWVudDplLmVudmlyb25tZW50LHBsYXRmb3JtOmUucGxhdGZvcm18fGBqYXZhc2NyaXB0YCxyZWxlYXNlOmUucmVsZWFzZSxjdWxwcml0OmUudHJhbnNhY3Rpb258fGk/LmZ1bmN0aW9ufHxgYCx0aW1lc3RhbXA6VihlLnRpbWVzdGFtcCl8fCgvKiBAX19QVVJFX18gKi8gbmV3IERhdGUoKSkudG9JU09TdHJpbmcoKSx0cmFuc2FjdGlvbjplLnRyYW5zYWN0aW9uLHRyYWNlX2lkOnR5cGVvZiBhPy50cmFjZV9pZD09YHN0cmluZ2A/YS50cmFjZV9pZDp2b2lkIDAsc2VydmVyX25hbWU6ZS5zZXJ2ZXJfbmFtZSxleGNlcHRpb246e3R5cGU6bj8udHlwZXx8KGUubGV2ZWw9PT1gaW5mb2A/YE1lc3NhZ2VgOmBFcnJvcmApLG1lc3NhZ2U6bj8udmFsdWV8fGZ0KGUpLGZpbGU6aT8uZmlsZW5hbWV8fGk/LmFic19wYXRoLGxpbmU6aT8ubGluZW5vLGZ1bmN0aW9uOmk/LmZ1bmN0aW9uLGNvbHVtbjppPy5jb2xub30sc3RhY2t0cmFjZTpkdChyKSxicmVhZGNydW1iczplLmJyZWFkY3J1bWJzLHJlcXVlc3Q6ZS5yZXF1ZXN0LHVzZXI6ZS51c2VyLHJ1bnRpbWU6ZS5jb250ZXh0cz8ucnVudGltZXx8ZS5jb250ZXh0cz8ub3MsdGFnczplLnRhZ3MsZXh0cmE6ZS5leHRyYXx8ZS5jb250ZXh0cyxzZGs6ZS5zZGs/e25hbWU6ZS5zZGsubmFtZSx2ZXJzaW9uOmUuc2RrLnZlcnNpb259OnZvaWQgMH19ZnVuY3Rpb24gbXQoZSl7bGV0IHQ9ZS5jb250ZXh0cz8udHJhY2Usbj10eXBlb2YgdD8udHJhY2VfaWQ9PWBzdHJpbmdgP3QudHJhY2VfaWQ6YGAscj10eXBlb2YgdD8uc3Bhbl9pZD09YHN0cmluZ2A/dC5zcGFuX2lkOmUuZXZlbnRfaWR8fGBgLGk9ZS50cmFuc2FjdGlvbnx8YGA7aWYoIW58fCFyfHwhaSlyZXR1cm47bGV0IGE9VihlLnN0YXJ0X3RpbWVzdGFtcCl8fFYoZS50aW1lc3RhbXApLG89VihlLnRpbWVzdGFtcCkscz1lLnJlcXVlc3QsYz10eXBlb2YgZS5jb250ZXh0cz8ucmVzcG9uc2U/LnN0YXR1c19jb2RlPT1gbnVtYmVyYD9lLmNvbnRleHRzLnJlc3BvbnNlLnN0YXR1c19jb2RlOnZvaWQgMDtyZXR1cm57dHJhY2VfaWQ6bi5zbGljZSgwLDY0KSx0cmFuc2FjdGlvbl9pZDpyLnJlcGxhY2UoLy0vZyxgYCkuc2xpY2UoMCw2NCksdHJhbnNhY3Rpb25fbmFtZTppLnNsaWNlKDAsMjU1KSxvcGVyYXRpb246dHlwZW9mIHQ/Lm9wPT1gc3RyaW5nYD90Lm9wOnZvaWQgMCxkdXJhdGlvbl9tczp1dChlLnN0YXJ0X3RpbWVzdGFtcCxlLnRpbWVzdGFtcCksc3RhdHVzOnR5cGVvZiB0Py5zdGF0dXM9PWBzdHJpbmdgP3Quc3RhdHVzOmBva2AsZW52aXJvbm1lbnQ6ZS5lbnZpcm9ubWVudCxyZWxlYXNlOmUucmVsZWFzZSxodHRwX21ldGhvZDpzPy5tZXRob2QsaHR0cF9zdGF0dXNfY29kZTpjLG1lYXN1cmVtZW50czplLm1lYXN1cmVtZW50cyx0YWdzOmUudGFncyxzdGFydGVkX2F0OmEsZW5kZWRfYXQ6byxzcGFuczplLnNwYW5zPy5zbGljZSgwLDIwMCkubWFwKGU9Pih7c3Bhbl9pZDpTdHJpbmcoZS5zcGFuX2lkfHxgYCkuc2xpY2UoMCw2NCkscGFyZW50X3NwYW5faWQ6ZS5wYXJlbnRfc3Bhbl9pZCxvcGVyYXRpb246ZS5vcHx8YGAsZGVzY3JpcHRpb246ZS5kZXNjcmlwdGlvbnx8YGAsZHVyYXRpb25fbXM6dXQoZS5zdGFydF90aW1lc3RhbXAsZS50aW1lc3RhbXApLHN0YXR1czplLnN0YXR1c3x8YG9rYCxkYXRhOmUuZGF0YSxzdGFydGVkX2F0OlYoZS5zdGFydF90aW1lc3RhbXApLGVuZGVkX2F0OlYoZS50aW1lc3RhbXApfSkpfX1mdW5jdGlvbiBodChlKXtsZXQgdD1bXSxuPVtdO2ZvcihsZXQgciBvZiBlWzFdKXtsZXQgZT1yWzBdPy50eXBlLGk9clsxXTtpZihpJiZ0eXBlb2YgaT09YG9iamVjdGApe2lmKGU9PT1gZXZlbnRgfHxlPT09dm9pZCAwKXQucHVzaChwdChpKSk7ZWxzZSBpZihlPT09YHRyYW5zYWN0aW9uYCl7bGV0IGU9bXQoaSk7ZSYmbi5wdXNoKGUpfX19cmV0dXJue2V2ZW50czp0LHRyYW5zYWN0aW9uczpufX1mdW5jdGlvbiBndChlLHQpe2xldCBuPVtdO2ZvcihsZXQgcj0wO3I8ZS5sZW5ndGg7cis9dCluLnB1c2goZS5zbGljZShyLHIrdCkpO3JldHVybiBufWNvbnN0IEg9U3ltYm9sLmZvcihgQnVnVHJhY2tCdWZmZXJGdWxsRXJyb3JgKTtmdW5jdGlvbiBfdChlPTEwMCl7bGV0IHQ9LyogQF9fUFVSRV9fICovIG5ldyBTZXQ7ZnVuY3Rpb24gbigpe3JldHVybiB0LnNpemU8ZX1mdW5jdGlvbiByKGUpe3QuZGVsZXRlKGUpfWZ1bmN0aW9uIGkoZSl7aWYoIW4oKSlyZXR1cm4gUWUoSCk7bGV0IGk9ZSgpO3JldHVybiB0LmFkZChpKSxpLnRoZW4oKCk9PnIoaSksKCk9PnIoaSkpLGl9ZnVuY3Rpb24gYShlKXtpZighdC5zaXplKXJldHVybiBaZSghMCk7bGV0IG49UHJvbWlzZS5hbGxTZXR0bGVkKEFycmF5LmZyb20odCkpLnRoZW4oKCk9PiEwKTtpZighZSlyZXR1cm4gbjtsZXQgcj1bbixuZXcgUHJvbWlzZSh0PT5IZShzZXRUaW1lb3V0KCgpPT50KCExKSxlKSkpXTtyZXR1cm4gUHJvbWlzZS5yYWNlKHIpfXJldHVybntnZXQgJCgpe3JldHVybiBBcnJheS5mcm9tKHQpfSxhZGQ6aSxkcmFpbjphfX1mdW5jdGlvbiB2dChlLHQ9dygpKXtsZXQgbj1wYXJzZUludChgJHtlfWAsMTApO2lmKCFpc05hTihuKSlyZXR1cm4gbioxZTM7bGV0IHI9RGF0ZS5wYXJzZShgJHtlfWApO3JldHVybiBpc05hTihyKT82ZTQ6ci10fWZ1bmN0aW9uIHl0KGUsdCl7cmV0dXJuIE1hdGgubWF4KGVbdF18fDAsZS5hbGx8fDApfWZ1bmN0aW9uIGJ0KGUsdCxuPXcoKSl7cmV0dXJuIHl0KGUsdCk+bn1mdW5jdGlvbiB4dChlLHQsbj13KCkpe2xldCByPXsuLi5lfTtyZXR1cm4gU3QodCxuLChlLHQpPT57cltlXT1NYXRoLm1heChyW2VdfHwwLHQpfSkscn1mdW5jdGlvbiBTdCh7c3RhdHVzQ29kZTplLGhlYWRlcnM6dH0sbixyKXtsZXQgaT10Py5bYHgtYnVndHJhY2stcmF0ZS1saW1pdHNgXSxhPXQ/LltgcmV0cnktYWZ0ZXJgXTtpZihpKWZvcihsZXQgZSBvZiBpLnRyaW0oKS5zcGxpdChgLGApKXtsZXRbdCxpLCwsYV09ZS5zcGxpdChgOmAsNSksbz1wYXJzZUludCh0LDEwKSxzPShpc05hTihvKT82MDpvKSoxZTM7aWYoIWkpcihgYWxsYCxuK3MpO2Vsc2UgZm9yKGxldCBlIG9mIGkuc3BsaXQoYDtgKSllPT09YG1ldHJpY19idWNrZXRgPyghYXx8YS5zcGxpdChgO2ApLmluY2x1ZGVzKGBjdXN0b21gKSkmJnIoZSxuK3MpOnIoZSxuK3MpfWVsc2UgYT9yKGBhbGxgLG4rdnQoYSxuKSk6ZT09PTQyOSYmcihgYWxsYCxuKzZlNCl9ZnVuY3Rpb24gQ3QoZSx0LG49X3QoZS5idWZmZXJTaXplfHw2NCkpe2xldCByPXt9O2Z1bmN0aW9uIGkodCxbbixyXSxpKXtsZXQgYT1LZShpKTtpPT09YHRyYW5zYWN0aW9uYCYmZS5yZWNvcmREcm9wcGVkRXZlbnQodCxgc3BhbmAsKHIuc3BhbnM/Lmxlbmd0aD8/MCkrMSksZS5yZWNvcmREcm9wcGVkRXZlbnQodCxhLHR5cGVvZiBuLml0ZW1fY291bnQ9PWBudW1iZXJgP24uaXRlbV9jb3VudDoxKX1mdW5jdGlvbiBhKGEpe2xldCBvPVtdO2lmKEIoYSwoZSx0KT0+e2J0KHIsS2UodCkpP3QhPT1gY2xpZW50X3JlcG9ydGAmJmkoYHJhdGVsaW1pdF9iYWNrb2ZmYCxlLHQpOm8ucHVzaChlKX0pLG8ubGVuZ3RoPT09MClyZXR1cm4gUHJvbWlzZS5yZXNvbHZlKHt9KTtsZXQgcz16KGFbMF0sbyksYz1lPT57VWUocyxbYGNsaWVudF9yZXBvcnRgXSk/ZCYmeS53YXJuKGBEcm9wcGluZyBjbGllbnQgcmVwb3J0LiBXaWxsIG5vdCBzZW5kIG91dGNvbWVzIChyZWFzb246ICR7ZX0pLmApOkIocywodCxuKT0+e2koZSx0LG4pfSl9O3JldHVybiBuLmFkZCgoKT0+e2xldCBuPWh0KHMpLGk9W107Zm9yKGxldCBlIG9mIGd0KG4uZXZlbnRzLDEwMCkpaS5wdXNoKHtib2R5OkpTT04uc3RyaW5naWZ5KHtldmVudHM6ZX0pfSk7aWYoZS5wZXJmb3JtYW5jZVVybClmb3IobGV0IHQgb2Ygbi50cmFuc2FjdGlvbnMpaS5wdXNoKHtib2R5OkpTT04uc3RyaW5naWZ5KHQpLHVybDplLnBlcmZvcm1hbmNlVXJsfSk7cmV0dXJuIGkubGVuZ3RoPT09MD9Qcm9taXNlLnJlc29sdmUoe3N0YXR1c0NvZGU6MjAwfSk6aS5yZWR1Y2UoKGUsbik9PmUudGhlbigoKT0+dChuKSksUHJvbWlzZS5yZXNvbHZlKHt9KSkudGhlbihlPT4ocj14dChyLGUpLGUuc3RhdHVzQ29kZT09PTQxMz8oZCYmeS5lcnJvcihgQnVnVHJhY2sgcmVzcG9uZGVkIHdpdGggc3RhdHVzIGNvZGUgNDEzLiBQYXlsb2FkIHdhcyBkaXNjYXJkZWQgZHVlIHRvIGV4Y2VlZGluZyBzaXplIGxpbWl0cy5gKSxjKGBzZW5kX2Vycm9yYCksZSk6KGQmJmUuc3RhdHVzQ29kZSE9PXZvaWQgMCYmKGUuc3RhdHVzQ29kZTwyMDB8fGUuc3RhdHVzQ29kZT49MzAwKSYmeS53YXJuKGBCdWdUcmFjayByZXNwb25kZWQgd2l0aCBzdGF0dXMgY29kZSAke2Uuc3RhdHVzQ29kZX0gdG8gc2VudCBldmVudC5gKSxlLnN0YXR1c0NvZGUhPT12b2lkIDAmJmUuc3RhdHVzQ29kZT49NDAwJiZlLnN0YXR1c0NvZGUhPT00MjkmJmMoYHNlbmRfZXJyb3JgKSxlKSksZT0+e3Rocm93IGMoYG5ldHdvcmtfZXJyb3JgKSxkJiZ5LmVycm9yKGBFbmNvdW50ZXJlZCBlcnJvciBydW5uaW5nIHRyYW5zcG9ydCByZXF1ZXN0OmAsZSksZX0pfSkudGhlbihlPT5lLGU9PntpZihlPT09SClyZXR1cm4gZCYmeS5lcnJvcihgU2tpcHBlZCBzZW5kaW5nIGV2ZW50IGJlY2F1c2UgYnVmZmVyIGlzIGZ1bGwuYCksYyhgcXVldWVfb3ZlcmZsb3dgKSxQcm9taXNlLnJlc29sdmUoe30pO3Rocm93IGV9KX1yZXR1cm57c2VuZDphLGZsdXNoOmU9Pm4uZHJhaW4oZSl9fWNvbnN0IHd0PS9eKFxTKzpcXHxcLz8pKFtcc1xTXSo/KSgoPzpcLnsxLDJ9fFteL1xcXSs/fCkoXC5bXi4vXFxdKnwpKSg/OlsvXFxdKikkLztmdW5jdGlvbiBUdChlKXtsZXQgdD1lLmxlbmd0aD4xMDI0P2A8dHJ1bmNhdGVkPiR7ZS5zbGljZSgtMTAyNCl9YDplLG49d3QuZXhlYyh0KTtyZXR1cm4gbj9uLnNsaWNlKDEpOltdfWZ1bmN0aW9uIEV0KGUpe2xldCB0PVR0KGUpLG49dFswXXx8YGAscj10WzFdO3JldHVybiFuJiYhcj9gLmA6KHImJihyPXIuc2xpY2UoMCxyLmxlbmd0aC0xKSksbityKX1mdW5jdGlvbiBEdChlLHQ9ITEpe3JldHVybiEodHx8ZSYmIWUuc3RhcnRzV2l0aChgL2ApJiYhZS5tYXRjaCgvXltBLVpdOi8pJiYhZS5zdGFydHNXaXRoKGAuYCkmJiFlLm1hdGNoKC9eW2EtekEtWl0oW2EtekEtWjAtOS5cLStdKSo6XC9cLy8pKSYmZSE9PXZvaWQgMCYmIWUuaW5jbHVkZXMoYG5vZGVfbW9kdWxlcy9gKX1mdW5jdGlvbiBPdChlLHQsbixyKXtsZXQgaT1lKCksYT0hMSxvPSEwO3JldHVybiBzZXRJbnRlcnZhbCgoKT0+e2xldCBlPWkuZ2V0VGltZU1zKCk7YT09PSExJiZlPnQrbiYmKGE9ITAsbyYmcigpKSxlPHQrbiYmKGE9ITEpfSwyMCkse3BvbGw6KCk9PntpLnJlc2V0KCl9LGVuYWJsZWQ6ZT0+e289ZX19fWZ1bmN0aW9uIGt0KGUsdCxuKXtsZXQgcj10P3QucmVwbGFjZSgvXmZpbGU6XC9cLy8sYGApOnZvaWQgMCxpPWUubG9jYXRpb24uY29sdW1uTnVtYmVyPT09dm9pZCAwP3ZvaWQgMDplLmxvY2F0aW9uLmNvbHVtbk51bWJlcisxLGE9ZS5sb2NhdGlvbi5saW5lTnVtYmVyPT09dm9pZCAwP3ZvaWQgMDplLmxvY2F0aW9uLmxpbmVOdW1iZXIrMTtyZXR1cm57ZmlsZW5hbWU6cixtb2R1bGU6bihyKSxmdW5jdGlvbjplLmZ1bmN0aW9uTmFtZXx8YD9gLGNvbG5vOmksbGluZW5vOmEsaW5fYXBwOnI/RHQocik6dm9pZCAwfX1mdW5jdGlvbiBBdChlKXtyZXR1cm4gZS5yZXBsYWNlKC9eW0EtWl06LyxgYCkucmVwbGFjZSgvXFwvZyxgL2ApfWZ1bmN0aW9uIGp0KGU9cHJvY2Vzcy5hcmd2WzFdP0V0KHByb2Nlc3MuYXJndlsxXSk6cHJvY2Vzcy5jd2QoKSx0PWk9PT1gXFxgKXtsZXQgbj10P0F0KGUpOmU7cmV0dXJuIGU9PntpZighZSlyZXR1cm47bGV0IGk9dD9BdChlKTplLHtkaXI6YSxiYXNlOm8sZXh0OnN9PXIucGFyc2UoaSk7KHM9PT1gLmpzYHx8cz09PWAubWpzYHx8cz09PWAuY2pzYCkmJihvPW8uc2xpY2UoMCxzLmxlbmd0aCotMSkpO2xldCBjPWRlY29kZVVSSUNvbXBvbmVudChvKTthfHwoYT1gLmApO2xldCBsPWEubGFzdEluZGV4T2YoYC9ub2RlX21vZHVsZXNgKTtpZihsPi0xKXJldHVybmAke2Euc2xpY2UobCsxNCkucmVwbGFjZSgvXC8vZyxgLmApfToke2N9YDtpZihhLnN0YXJ0c1dpdGgobikpe2xldCBlPWEuc2xpY2Uobi5sZW5ndGgrMSkucmVwbGFjZSgvXC8vZyxgLmApO3JldHVybiBlP2Ake2V9OiR7Y31gOmN9cmV0dXJuIGN9fWNvbnN0IFU9U3ltYm9sKGBBZ2VudEJhc2VJbnRlcm5hbFN0YXRlYCk7dmFyIE10PWNsYXNzIGV4dGVuZHMgbHtjb25zdHJ1Y3RvcihlKXtzdXBlcihlKSx0aGlzW1VdPXt9fWlzU2VjdXJlRW5kcG9pbnQoZSl7aWYoZSl7aWYodHlwZW9mIGUuc2VjdXJlRW5kcG9pbnQ9PWBib29sZWFuYClyZXR1cm4gZS5zZWN1cmVFbmRwb2ludDtpZih0eXBlb2YgZS5wcm90b2NvbD09YHN0cmluZ2ApcmV0dXJuIGUucHJvdG9jb2w9PT1gaHR0cHM6YH1sZXR7c3RhY2s6dH09LyogQF9fUFVSRV9fICovIEVycm9yKCk7cmV0dXJuIHR5cGVvZiB0PT1gc3RyaW5nYCYmdC5zcGxpdChgCmApLnNvbWUoZT0+ZS5pbmRleE9mKGAoaHR0cHMuanM6YCkhPT0tMXx8ZS5pbmRleE9mKGBub2RlOmh0dHBzOmApIT09LTEpfWNyZWF0ZVNvY2tldChlLHQsbil7bGV0IHI9ey4uLnQsc2VjdXJlRW5kcG9pbnQ6dGhpcy5pc1NlY3VyZUVuZHBvaW50KHQpfTtQcm9taXNlLnJlc29sdmUoKS50aGVuKCgpPT50aGlzLmNvbm5lY3QoZSxyKSkudGhlbihpPT57aWYoaSBpbnN0YW5jZW9mIGwpcmV0dXJuIGkuYWRkUmVxdWVzdChlLHIpO3RoaXNbVV0uY3VycmVudFNvY2tldD1pLHN1cGVyLmNyZWF0ZVNvY2tldChlLHQsbil9LG4pfWNyZWF0ZUNvbm5lY3Rpb24oKXtsZXQgZT10aGlzW1VdLmN1cnJlbnRTb2NrZXQ7aWYodGhpc1tVXS5jdXJyZW50U29ja2V0PXZvaWQgMCwhZSl0aHJvdyBFcnJvcigiTm8gc29ja2V0IHdhcyByZXR1cm5lZCBpbiB0aGUgYGNvbm5lY3QoKWAgZnVuY3Rpb24iKTtyZXR1cm4gZX1nZXQgZGVmYXVsdFBvcnQoKXtyZXR1cm4gdGhpc1tVXS5kZWZhdWx0UG9ydD8/KHRoaXMucHJvdG9jb2w9PT1gaHR0cHM6YD80NDM6ODApfXNldCBkZWZhdWx0UG9ydChlKXt0aGlzW1VdJiYodGhpc1tVXS5kZWZhdWx0UG9ydD1lKX1nZXQgcHJvdG9jb2woKXtyZXR1cm4gdGhpc1tVXS5wcm90b2NvbD8/KHRoaXMuaXNTZWN1cmVFbmRwb2ludCgpP2BodHRwczpgOmBodHRwOmApfXNldCBwcm90b2NvbChlKXt0aGlzW1VdJiYodGhpc1tVXS5wcm90b2NvbD1lKX19O2Z1bmN0aW9uIFcoLi4uZSl7eS5sb2coYFtodHRwcy1wcm94eS1hZ2VudDpwYXJzZS1wcm94eS1yZXNwb25zZV1gLC4uLmUpfWZ1bmN0aW9uIE50KGUpe3JldHVybiBuZXcgUHJvbWlzZSgodCxuKT0+e2xldCByPTAsaT1bXTtmdW5jdGlvbiBhKCl7bGV0IHQ9ZS5yZWFkKCk7dD9sKHQpOmUub25jZShgcmVhZGFibGVgLGEpfWZ1bmN0aW9uIG8oKXtlLnJlbW92ZUxpc3RlbmVyKGBlbmRgLHMpLGUucmVtb3ZlTGlzdGVuZXIoYGVycm9yYCxjKSxlLnJlbW92ZUxpc3RlbmVyKGByZWFkYWJsZWAsYSl9ZnVuY3Rpb24gcygpe28oKSxXKGBvbmVuZGApLG4oLyogQF9fUFVSRV9fICovIEVycm9yKGBQcm94eSBjb25uZWN0aW9uIGVuZGVkIGJlZm9yZSByZWNlaXZpbmcgQ09OTkVDVCByZXNwb25zZWApKX1mdW5jdGlvbiBjKGUpe28oKSxXKGBvbmVycm9yICVvYCxlKSxuKGUpfWZ1bmN0aW9uIGwocyl7aS5wdXNoKHMpLHIrPXMubGVuZ3RoO2xldCBjPUJ1ZmZlci5jb25jYXQoaSxyKSxsPWMuaW5kZXhPZihgXHIKXHIKYCk7aWYobD09PS0xKXtXKGBoYXZlIG5vdCByZWNlaXZlZCBlbmQgb2YgSFRUUCBoZWFkZXJzIHlldC4uLmApLGEoKTtyZXR1cm59bGV0IHU9Yy5zdWJhcnJheSgwLGwpLnRvU3RyaW5nKGBhc2NpaWApLnNwbGl0KGBccgpgKSxkPXUuc2hpZnQoKTtpZighZClyZXR1cm4gZS5kZXN0cm95KCksbigvKiBAX19QVVJFX18gKi8gRXJyb3IoYE5vIGhlYWRlciByZWNlaXZlZCBmcm9tIHByb3h5IENPTk5FQ1QgcmVzcG9uc2VgKSk7bGV0IGY9ZC5zcGxpdChgIGApLHA9KyhmWzFdfHwwKSxtPWYuc2xpY2UoMikuam9pbihgIGApLGg9e307Zm9yKGxldCB0IG9mIHUpe2lmKCF0KWNvbnRpbnVlO2xldCByPXQuaW5kZXhPZihgOmApO2lmKHI9PT0tMSlyZXR1cm4gZS5kZXN0cm95KCksbigvKiBAX19QVVJFX18gKi8gRXJyb3IoYEludmFsaWQgaGVhZGVyIGZyb20gcHJveHkgQ09OTkVDVCByZXNwb25zZTogIiR7dH0iYCkpO2xldCBpPXQuc2xpY2UoMCxyKS50b0xvd2VyQ2FzZSgpLGE9dC5zbGljZShyKzEpLnRyaW1TdGFydCgpLG89aFtpXTt0eXBlb2Ygbz09YHN0cmluZ2A/aFtpXT1bbyxhXTpBcnJheS5pc0FycmF5KG8pP28ucHVzaChhKTpoW2ldPWF9VyhgZ290IHByb3h5IHNlcnZlciByZXNwb25zZTogJW8gJW9gLGQsaCksbygpLHQoe2Nvbm5lY3Q6e3N0YXR1c0NvZGU6cCxzdGF0dXNUZXh0Om0saGVhZGVyczpofSxidWZmZXJlZDpjfSl9ZS5vbihgZXJyb3JgLGMpLGUub24oYGVuZGAscyksYSgpfSl9ZnVuY3Rpb24gRyguLi5lKXt5LmxvZyhgW2h0dHBzLXByb3h5LWFnZW50XWAsLi4uZSl9dmFyIFB0PWNsYXNzIGV4dGVuZHMgTXR7Y29uc3RydWN0b3IoZSx0KXtzdXBlcih0KSx0aGlzLm9wdGlvbnM9e30sdGhpcy5wcm94eT10eXBlb2YgZT09YHN0cmluZ2A/bmV3IFVSTChlKTplLHRoaXMucHJveHlIZWFkZXJzPXQ/LmhlYWRlcnM/P3t9LEcoYENyZWF0aW5nIG5ldyBIdHRwc1Byb3h5QWdlbnQgaW5zdGFuY2U6ICVvYCx0aGlzLnByb3h5LmhyZWYpO2xldCBuPSh0aGlzLnByb3h5Lmhvc3RuYW1lfHx0aGlzLnByb3h5Lmhvc3QpLnJlcGxhY2UoL15cW3xcXSQvZyxgYCkscj10aGlzLnByb3h5LnBvcnQ/cGFyc2VJbnQodGhpcy5wcm94eS5wb3J0LDEwKTp0aGlzLnByb3h5LnByb3RvY29sPT09YGh0dHBzOmA/NDQzOjgwO3RoaXMuY29ubmVjdE9wdHM9e0FMUE5Qcm90b2NvbHM6W2BodHRwLzEuMWBdLC4uLnQ/SXQodCxgaGVhZGVyc2ApOm51bGwsaG9zdDpuLHBvcnQ6cn19YXN5bmMgY29ubmVjdChlLHQpe2xldHtwcm94eTpufT10aGlzO2lmKCF0Lmhvc3QpdGhyb3cgVHlwZUVycm9yKGBObyAiaG9zdCIgcHJvdmlkZWRgKTtsZXQgcjtpZihuLnByb3RvY29sPT09YGh0dHBzOmApe0coIkNyZWF0aW5nIGB0bHMuU29ja2V0YDogJW8iLHRoaXMuY29ubmVjdE9wdHMpO2xldCBlPXRoaXMuY29ubmVjdE9wdHMuc2VydmVybmFtZXx8dGhpcy5jb25uZWN0T3B0cy5ob3N0O3I9dS5jb25uZWN0KHsuLi50aGlzLmNvbm5lY3RPcHRzLHNlcnZlcm5hbWU6ZSYmYS5pc0lQKGUpP3ZvaWQgMDplfSl9ZWxzZSBHKCJDcmVhdGluZyBgbmV0LlNvY2tldGA6ICVvIix0aGlzLmNvbm5lY3RPcHRzKSxyPWEuY29ubmVjdCh0aGlzLmNvbm5lY3RPcHRzKTtsZXQgaT10eXBlb2YgdGhpcy5wcm94eUhlYWRlcnM9PWBmdW5jdGlvbmA/dGhpcy5wcm94eUhlYWRlcnMoKTp7Li4udGhpcy5wcm94eUhlYWRlcnN9LG89YS5pc0lQdjYodC5ob3N0KT9gWyR7dC5ob3N0fV1gOnQuaG9zdCxzPWBDT05ORUNUICR7b306JHt0LnBvcnR9IEhUVFAvMS4xXHIKYDtpZihuLnVzZXJuYW1lfHxuLnBhc3N3b3JkKXtsZXQgZT1gJHtkZWNvZGVVUklDb21wb25lbnQobi51c2VybmFtZSl9OiR7ZGVjb2RlVVJJQ29tcG9uZW50KG4ucGFzc3dvcmQpfWA7aVtgUHJveHktQXV0aG9yaXphdGlvbmBdPWBCYXNpYyAke0J1ZmZlci5mcm9tKGUpLnRvU3RyaW5nKGBiYXNlNjRgKX1gfWkuSG9zdD1gJHtvfToke3QucG9ydH1gLGlbYFByb3h5LUNvbm5lY3Rpb25gXXx8KGlbYFByb3h5LUNvbm5lY3Rpb25gXT10aGlzLmtlZXBBbGl2ZT9gS2VlcC1BbGl2ZWA6YGNsb3NlYCk7Zm9yKGxldCBlIG9mIE9iamVjdC5rZXlzKGkpKXMrPWAke2V9OiAke2lbZV19XHIKYDtsZXQgYz1OdChyKTtyLndyaXRlKGAke3N9XHIKYCk7bGV0e2Nvbm5lY3Q6bCxidWZmZXJlZDpkfT1hd2FpdCBjO2lmKGUuZW1pdChgcHJveHlDb25uZWN0YCxsKSx0aGlzLmVtaXQoYHByb3h5Q29ubmVjdGAsbCxlKSxsLnN0YXR1c0NvZGU9PT0yMDApe2lmKGUub25jZShgc29ja2V0YCxGdCksdC5zZWN1cmVFbmRwb2ludCl7RyhgVXBncmFkaW5nIHNvY2tldCBjb25uZWN0aW9uIHRvIFRMU2ApO2xldCBlPXQuc2VydmVybmFtZXx8dC5ob3N0O3JldHVybiB1LmNvbm5lY3Qoey4uLkl0KHQsYGhvc3RgLGBwYXRoYCxgcG9ydGApLHNvY2tldDpyLHNlcnZlcm5hbWU6YS5pc0lQKGUpP3ZvaWQgMDplfSl9cmV0dXJuIHJ9ci5kZXN0cm95KCk7bGV0IGY9bmV3IGEuU29ja2V0KHt3cml0YWJsZTohMX0pO3JldHVybiBmLnJlYWRhYmxlPSEwLGUub25jZShgc29ja2V0YCxlPT57RyhgUmVwbGF5aW5nIHByb3h5IGJ1ZmZlciBmb3IgZmFpbGVkIHJlcXVlc3RgKSxlLnB1c2goZCksZS5wdXNoKG51bGwpfSksZn19O2Z1bmN0aW9uIEZ0KGUpe2UucmVzdW1lKCl9ZnVuY3Rpb24gSXQoZSwuLi50KXtsZXQgbj17fSxyO2ZvcihyIGluIGUpdC5pbmNsdWRlcyhyKXx8KG5bcl09ZVtyXSk7cmV0dXJuIG59ZnVuY3Rpb24gTHQoZSl7cmV0dXJuIG5ldyBvKHtyZWFkKCl7dGhpcy5wdXNoKGUpLHRoaXMucHVzaChudWxsKX19KX1mdW5jdGlvbiBSdChlKXtsZXQgdDt0cnl7dD1uZXcgVVJMKGUudXJsKX1jYXRjaHtyZXR1cm4gdGUoKCk9Pntjb25zb2xlLndhcm4oYFtAYnVndHJhY2svbm9kZV06IEludmFsaWQgZHNuIG9yIHR1bm5lbCBvcHRpb24sIHdpbGwgbm90IHNlbmQgYW55IGV2ZW50cy4gVGhlIHR1bm5lbCBvcHRpb24gbXVzdCBiZSBhIGZ1bGwgVVJMIHdoZW4gdXNlZC5gKX0pLEN0KGUsKCk9PlByb21pc2UucmVzb2x2ZSh7fSkpfWxldCBuPXQucHJvdG9jb2w9PT1gaHR0cHM6YD9zOmMscj16dCh0LHtwcm94eTplLnByb3h5LGtlZXBBbGl2ZTplLmtlZXBBbGl2ZX0pO3JldHVybiBDdChlLFZ0KGUsZS5odHRwTW9kdWxlPz9uLHIpKX1mdW5jdGlvbiB6dChlLHQ9e30pe2xldCBuPWUucHJvdG9jb2w9PT1gaHR0cHM6YCxyPXQucHJveHk9PT0hMT92b2lkIDA6QnQoZSx0LnByb3h5fHwobj9wcm9jZXNzLmVudi5odHRwc19wcm94eTp2b2lkIDApfHxwcm9jZXNzLmVudi5odHRwX3Byb3h5KTtyZXR1cm4gcj9uZXcgUHQocik6bmV3KG4/czpjKS5BZ2VudCh7a2VlcEFsaXZlOnQua2VlcEFsaXZlPz8hMCxtYXhTb2NrZXRzOjMwLHRpbWVvdXQ6MmUzfSl9ZnVuY3Rpb24gQnQoZSx0KXtsZXR7bm9fcHJveHk6bn09cHJvY2Vzcy5lbnY7aWYoIW4/LnNwbGl0KGAsYCkuc29tZSh0PT5lLmhvc3QuZW5kc1dpdGgodCl8fGUuaG9zdG5hbWUuZW5kc1dpdGgodCkpKXJldHVybiB0fWZ1bmN0aW9uIFZ0KGUsdCxuKXtyZXR1cm4gZnVuY3Rpb24ocil7bGV0e2hvc3RuYW1lOmkscGF0aG5hbWU6YSxwb3J0Om8scHJvdG9jb2w6cyxzZWFyY2g6Y309bmV3IFVSTChyLnVybHx8ZS51cmwpLGw9dT0+bmV3IFByb21pc2UoKGQsZik9PntZZSgoKT0+e2xldCBwPUx0KHIuYm9keSksbT17IkNvbnRlbnQtVHlwZSI6YGFwcGxpY2F0aW9uL2pzb25gLC4uLmUuaGVhZGVyc30saD1pLnN0YXJ0c1dpdGgoYFtgKSxnPXQucmVxdWVzdCh7bWV0aG9kOmBQT1NUYCxhZ2VudDpuLGhlYWRlcnM6bSxob3N0bmFtZTpoP2kuc2xpY2UoMSwtMSk6aSxwYXRoOmAke2F9JHtjfWAscG9ydDpvLHByb3RvY29sOnMsY2E6ZS5jYUNlcnRzfSxlPT57ZS5vbihgZGF0YWAsKCk9Pnt9KSxlLm9uKGBlbmRgLCgpPT57fSksZS5zZXRFbmNvZGluZyhgdXRmOGApO2xldCB0PWUuaGVhZGVyc1tgcmV0cnktYWZ0ZXJgXT8/bnVsbCxuPWUuaGVhZGVyc1tgeC1idWd0cmFjay1yYXRlLWxpbWl0c2BdPz9udWxsO2Qoe3N0YXR1c0NvZGU6ZS5zdGF0dXNDb2RlLGhlYWRlcnM6eyJyZXRyeS1hZnRlciI6dCwieC1idWd0cmFjay1yYXRlLWxpbWl0cyI6QXJyYXkuaXNBcnJheShuKT9uWzBdfHxudWxsOm59fSl9KTtnLm9uKGBlcnJvcmAsZT0+e3UmJmcucmV1c2VkU29ja2V0JiZlLmNvZGU9PT1gRUNPTk5SRVNFVGA/ZChsKCExKSk6ZihlKX0pLHAucGlwZShnKX0pfSk7cmV0dXJuIGwoITApfX1jb25zdCBLPW47bGV0IHEsSj0wLFk9e307ZnVuY3Rpb24gWChlKXtLLmRlYnVnJiZjb25zb2xlLmxvZyhgW0FOUiBXb3JrZXJdICR7ZX1gKX1jb25zdCBaPVJ0KHt1cmw6b3QoSy5kc24sSy50dW5uZWwsSy5zZGtNZXRhZGF0YS5zZGspLHBlcmZvcm1hbmNlVXJsOmF0KEsuZHNuKSxoZWFkZXJzOnN0KEsuZHNuLnB1YmxpY0tleSkscmVjb3JkRHJvcHBlZEV2ZW50OigpPT57fX0pO2FzeW5jIGZ1bmN0aW9uIEh0KCl7aWYocSl7WChgU2VuZGluZyBhYm5vcm1hbCBzZXNzaW9uYCksayhxLHtzdGF0dXM6YGFibm9ybWFsYCxhYm5vcm1hbF9tZWNoYW5pc206YGFucl9mb3JlZ3JvdW5kYCxyZWxlYXNlOksucmVsZWFzZSxlbnZpcm9ubWVudDpLLmVudmlyb25tZW50fSk7bGV0IGU9dHQocSxLLmRzbixLLnNka01ldGFkYXRhLEsudHVubmVsKTtYKEpTT04uc3RyaW5naWZ5KGUpKSxhd2FpdCBaLnNlbmQoZSk7dHJ5e3Q/LnBvc3RNZXNzYWdlKGBzZXNzaW9uLWVuZGVkYCl9Y2F0Y2h7fX19WChgU3RhcnRlZGApO2Z1bmN0aW9uIFV0KGUpe2lmKCFlKXJldHVybjtsZXQgdD1sZShlKTtpZihLLmFwcFJvb3RQYXRoKWZvcihsZXQgZSBvZiB0KWUuZmlsZW5hbWUmJihlLmZpbGVuYW1lPWhlKGUuZmlsZW5hbWUsSy5hcHBSb290UGF0aCkpO3JldHVybiB0fWZ1bmN0aW9uIFd0KGUpe2lmKE9iamVjdC5rZXlzKFkpLmxlbmd0aD09PTApcmV0dXJuO2xldCB0PUsuYXBwUm9vdFBhdGg/e306WTtpZihLLmFwcFJvb3RQYXRoKWZvcihsZXRbZSxuXW9mIE9iamVjdC5lbnRyaWVzKFkpKXRbaGUoZSxLLmFwcFJvb3RQYXRoKV09bjtsZXQgbj0vKiBAX19QVVJFX18gKi8gbmV3IE1hcDtmb3IobGV0IHIgb2YgZS5leGNlcHRpb24/LnZhbHVlc3x8W10pZm9yKGxldCBlIG9mIHIuc3RhY2t0cmFjZT8uZnJhbWVzfHxbXSl7bGV0IHI9ZS5hYnNfcGF0aHx8ZS5maWxlbmFtZTtyJiZ0W3JdJiZuLnNldChyLHRbcl0pfWlmKG4uc2l6ZT4wKXtsZXQgdD1bXTtmb3IobGV0W2Uscl1vZiBuLmVudHJpZXMoKSl0LnB1c2goe3R5cGU6YHNvdXJjZW1hcGAsY29kZV9maWxlOmUsZGVidWdfaWQ6cn0pO2UuZGVidWdfbWV0YT17aW1hZ2VzOnR9fX1mdW5jdGlvbiBHdChlLHQpe2lmKExlKGUsdCksIWUuY29udGV4dHM/LnRyYWNlKXtsZXR7dHJhY2VJZDpuLHBhcmVudFNwYW5JZDpyLHByb3BhZ2F0aW9uU3BhbklkOml9PXQucHJvcGFnYXRpb25Db250ZXh0O2UuY29udGV4dHM9e3RyYWNlOnt0cmFjZV9pZDpuLHNwYW5faWQ6aXx8RGUoKSxwYXJlbnRfc3Bhbl9pZDpyfSwuLi5lLmNvbnRleHRzfX19YXN5bmMgZnVuY3Rpb24gUShlLHQpe2lmKEo+PUsubWF4QW5yRXZlbnRzKXJldHVybjtKKz0xLGF3YWl0IEh0KCksWChgU2VuZGluZyBldmVudGApO2xldCBuPXtldmVudF9pZDpFKCksY29udGV4dHM6Sy5jb250ZXh0cyxyZWxlYXNlOksucmVsZWFzZSxlbnZpcm9ubWVudDpLLmVudmlyb25tZW50LGRpc3Q6Sy5kaXN0LHBsYXRmb3JtOmBub2RlYCxsZXZlbDpgZXJyb3JgLGV4Y2VwdGlvbjp7dmFsdWVzOlt7dHlwZTpgQXBwbGljYXRpb25Ob3RSZXNwb25kaW5nYCx2YWx1ZTpgQXBwbGljYXRpb24gTm90IFJlc3BvbmRpbmcgZm9yIGF0IGxlYXN0ICR7Sy5hbnJUaHJlc2hvbGR9IG1zYCxzdGFja3RyYWNlOntmcmFtZXM6VXQoZSl9LG1lY2hhbmlzbTp7dHlwZTpgQU5SYH19XX0sdGFnczpLLnN0YXRpY1RhZ3N9O3QmJkd0KG4sdCksV3Qobik7bGV0IHI9bnQobixLLmRzbixLLnNka01ldGFkYXRhLEsudHVubmVsKTtYKEpTT04uc3RyaW5naWZ5KHIpKSxhd2FpdCBaLnNlbmQociksYXdhaXQgWi5mbHVzaCgyZTMpLEo+PUsubWF4QW5yRXZlbnRzJiZzZXRUaW1lb3V0KCgpPT57cHJvY2Vzcy5leGl0KDApfSw1ZTMpfWxldCAkO2lmKEsuY2FwdHVyZVN0YWNrVHJhY2Upe1goYENvbm5lY3RpbmcgdG8gZGVidWdnZXJgKTtsZXQgdD1uZXcgZTt0LmNvbm5lY3RUb01haW5UaHJlYWQoKSxYKGBDb25uZWN0ZWQgdG8gZGVidWdnZXJgKTtsZXQgbj0vKiBAX19QVVJFX18gKi8gbmV3IE1hcDt0Lm9uKGBEZWJ1Z2dlci5zY3JpcHRQYXJzZWRgLGU9PntuLnNldChlLnBhcmFtcy5zY3JpcHRJZCxlLnBhcmFtcy51cmwpfSksdC5vbihgRGVidWdnZXIucGF1c2VkYCxlPT57aWYoZS5wYXJhbXMucmVhc29uPT09YG90aGVyYCl0cnl7WChgRGVidWdnZXIgcGF1c2VkYCk7bGV0IHI9Wy4uLmUucGFyYW1zLmNhbGxGcmFtZXNdLGk9Sy5hcHBSb290UGF0aD9qdChLLmFwcFJvb3RQYXRoKTooKT0+dm9pZCAwLGE9ci5tYXAoZT0+a3QoZSxuLmdldChlLmxvY2F0aW9uLnNjcmlwdElkKSxpKSksbz1zZXRUaW1lb3V0KCgpPT57UShhKS50aGVuKG51bGwsKCk9PntYKGBTZW5kaW5nIEFOUiBldmVudCBmYWlsZWQuYCl9KX0sNWUzKTt0LnBvc3QoYFJ1bnRpbWUuZXZhbHVhdGVgLHtleHByZXNzaW9uOmBnbG9iYWwuX19CVUdUUkFDS19HRVRfU0NPUEVTX18oKTtgLHNpbGVudDohMCxyZXR1cm5CeVZhbHVlOiEwfSwoZSxuKT0+e2UmJlgoYEVycm9yIGV4ZWN1dGluZyBzY3JpcHQ6ICcke2UubWVzc2FnZX0nYCksY2xlYXJUaW1lb3V0KG8pO2xldCByPW4/LnJlc3VsdD9uLnJlc3VsdC52YWx1ZTp2b2lkIDA7dC5wb3N0KGBEZWJ1Z2dlci5yZXN1bWVgKSx0LnBvc3QoYERlYnVnZ2VyLmRpc2FibGVgKSxRKGEscikudGhlbihudWxsLCgpPT57WChgU2VuZGluZyBBTlIgZXZlbnQgZmFpbGVkLmApfSl9KX1jYXRjaChlKXt0aHJvdyB0LnBvc3QoYERlYnVnZ2VyLnJlc3VtZWApLHQucG9zdChgRGVidWdnZXIuZGlzYWJsZWApLGV9fSksJD0oKT0+e3RyeXt0LnBvc3QoYERlYnVnZ2VyLmVuYWJsZWAsKCk9Pnt0LnBvc3QoYERlYnVnZ2VyLnBhdXNlYCl9KX1jYXRjaHt9fX1mdW5jdGlvbiBLdCgpe2xldCBlPXByb2Nlc3MuaHJ0aW1lLmJpZ2ludCgpO3JldHVybntnZXRUaW1lTXM6KCk9Pk51bWJlcigocHJvY2Vzcy5ocnRpbWUuYmlnaW50KCktZSkvMTAwMDAwMG4pLHJlc2V0OigpPT57ZT1wcm9jZXNzLmhydGltZS5iaWdpbnQoKX19fWZ1bmN0aW9uIHF0KCl7WChgV2F0Y2hkb2cgdGltZW91dGApLCQ/KFgoYFBhdXNpbmcgZGVidWdnZXIgdG8gY2FwdHVyZSBzdGFjayB0cmFjZWApLCQoKSk6KFgoYENhcHR1cmluZyBldmVudCB3aXRob3V0IGEgc3RhY2sgdHJhY2VgKSxRKCkudGhlbihudWxsLCgpPT57WChgU2VuZGluZyBBTlIgZXZlbnQgZmFpbGVkIG9uIHdhdGNoZG9nIHRpbWVvdXQuYCl9KSl9Y29uc3R7cG9sbDpKdH09T3QoS3QsSy5wb2xsSW50ZXJ2YWwsSy5hbnJUaHJlc2hvbGQscXQpO3Q/Lm9uKGBtZXNzYWdlYCxlPT57ZS5zZXNzaW9uJiYocT1DZShlLnNlc3Npb24pKSxlLmRlYnVnSW1hZ2VzJiYoWT1lLmRlYnVnSW1hZ2VzKSxKdCgpfSksdD8ucG9zdE1lc3NhZ2UoYHdvcmtlci1yZWFkeWApOw==";
const DEFAULT_INTERVAL = 50;
const DEFAULT_HANG_THRESHOLD = 5e3;
function log(message, ...args) {
	_bugtrack_core.debug.log(`[ANR] ${message}`, ...args);
}
function globalWithScopeFetchFn() {
	return _bugtrack_core.GLOBAL_OBJ;
}
/** Fetches merged scope data */
function getScopeData() {
	const scope = (0, _bugtrack_core.getCombinedScopeData)((0, _bugtrack_core.getIsolationScope)(), (0, _bugtrack_core.getCurrentScope)());
	scope.attachments = [];
	scope.eventProcessors = [];
	return scope;
}
/**
* Gets contexts by calling all event processors. This shouldn't be called until all integrations are setup
*/
async function getContexts(client) {
	let event = { message: "ANR" };
	const eventHint = {};
	for (const processor of client.getEventProcessors()) {
		if (event === null) break;
		if (processor.id === "Dedupe") continue;
		event = await processor(event, eventHint);
	}
	return event?.contexts || {};
}
const INTEGRATION_NAME = "Anr";
const _anrIntegration = ((options = {}) => {
	let worker;
	let client;
	let workerReady;
	const gbl = globalWithScopeFetchFn();
	gbl.__BUGTRACK_GET_SCOPES__ = getScopeData;
	return {
		name: INTEGRATION_NAME,
		startWorker: () => {
			if (worker) return;
			const initializedClient = client;
			if (initializedClient) workerReady = new Promise((resolve) => {
				worker = _startWorker(initializedClient, options, resolve);
			});
		},
		stopWorker: () => {
			if (worker) {
				workerReady = void 0;
				worker.then((stop) => {
					stop();
					worker = void 0;
				});
			}
		},
		waitUntilWorkerReady: () => workerReady ?? Promise.resolve(),
		async setup(initClient) {
			client = initClient;
			if (options.captureStackTrace && await isDebuggerEnabled()) {
				_bugtrack_core.debug.warn("ANR captureStackTrace has been disabled because the debugger was already enabled");
				options.captureStackTrace = false;
			}
			setImmediate(() => this.startWorker());
		}
	};
});
/**
* Application Not Responding (ANR) integration for Node.js applications.
*
* @deprecated The ANR integration has been deprecated. Use `eventLoopBlockIntegration` from `@bugtrack/node-native` instead.
*
* Detects when the Node.js main thread event loop is blocked for more than the configured
* threshold (5 seconds by default) and reports these as BugTrack events.
*
* ANR detection uses a worker thread to monitor the event loop in the main app thread.
* The main app thread sends a heartbeat message to the ANR worker thread every 50ms by default.
* If the ANR worker does not receive a heartbeat message for the configured threshold duration,
* it triggers an ANR event.
*
* - Node.js 16.17.0 or higher
* - Only supported in the Node.js runtime (not browsers)
* - Not supported for Node.js clusters
*
* Overhead should be minimal:
* - Main thread: Only polling the ANR worker over IPC every 50ms
* - Worker thread: Consumes around 10-20 MB of RAM
* - When ANR detected: Brief pause in debugger to capture stack trace (negligible compared to the blocking)
*
* @example
* ```javascript
* BugTrack.init({
*   dsn: "https://examplePublicKey@o0.ingest.bugtrack.io/0",
*   integrations: [
*     BugTrack.anrIntegration({
*       anrThreshold: 5000,
*       captureStackTrace: true,
*       pollInterval: 50,
*     }),
*   ],
* });
* ```
*/
const anrIntegration = /* @__PURE__ */ (0, _bugtrack_core.defineIntegration)(_anrIntegration);
/**
* Starts the ANR worker thread
*
* @returns A function to stop the worker
*/
async function _startWorker(client, integrationOptions, onReady) {
	const dsn = client.getDsn();
	if (!dsn) return () => {};
	const contexts = await getContexts(client);
	delete contexts.app?.app_memory;
	delete contexts.device?.free_memory;
	const initOptions = client.getOptions();
	const sdkMetadata = client.getSdkMetadata() || {};
	if (sdkMetadata.sdk) sdkMetadata.sdk.integrations = initOptions.integrations.map((i) => i.name);
	const options = {
		debug: _bugtrack_core.debug.isEnabled(),
		dsn,
		tunnel: initOptions.tunnel,
		environment: initOptions.environment || "production",
		release: initOptions.release,
		dist: initOptions.dist,
		sdkMetadata,
		appRootPath: integrationOptions.appRootPath,
		pollInterval: integrationOptions.pollInterval || DEFAULT_INTERVAL,
		anrThreshold: integrationOptions.anrThreshold || DEFAULT_HANG_THRESHOLD,
		captureStackTrace: !!integrationOptions.captureStackTrace,
		maxAnrEvents: integrationOptions.maxAnrEvents || 1,
		staticTags: integrationOptions.staticTags || {},
		contexts
	};
	if (options.captureStackTrace) {
		const inspector = await import("node:inspector");
		if (!inspector.url()) inspector.open(0);
	}
	const worker = new node_worker_threads.Worker(new URL(`data:application/javascript;base64,${base64WorkerScript}`), {
		workerData: options,
		execArgv: [],
		env: {
			...process.env,
			NODE_OPTIONS: void 0
		}
	});
	process.on("exit", () => {
		worker.terminate();
	});
	const timer = setInterval(() => {
		try {
			const currentSession = (0, _bugtrack_core.getIsolationScope)().getSession();
			const session = currentSession ? {
				...currentSession,
				toJSON: void 0
			} : void 0;
			worker.postMessage({
				session,
				debugImages: (0, _bugtrack_core.getFilenameToDebugIdMap)(initOptions.stackParser)
			});
		} catch {}
	}, options.pollInterval);
	timer.unref();
	worker.on("message", (msg) => {
		if (msg === "session-ended") {
			log("ANR event sent from ANR worker. Clearing session in this thread.");
			(0, _bugtrack_core.getIsolationScope)().setSession(void 0);
		} else if (msg === "worker-ready") onReady?.();
	});
	worker.once("error", (err) => {
		clearInterval(timer);
		log("ANR worker error", err);
	});
	worker.once("exit", (code) => {
		clearInterval(timer);
		log("ANR worker exit", code);
	});
	worker.unref();
	return () => {
		worker.terminate();
		clearInterval(timer);
	};
}
/**
* Temporarily disables ANR detection for the duration of a callback function.
*
* This utility function allows you to disable ANR detection during operations that
* are expected to block the event loop, such as intensive computational tasks or
* synchronous I/O operations.
*
* @deprecated The ANR integration has been deprecated. Use `eventLoopBlockIntegration` from `@bugtrack/node-native` instead.
*/
function disableAnrDetectionForCallback(callback) {
	const integration = (0, _bugtrack_core.getClient)()?.getIntegrationByName(INTEGRATION_NAME);
	if (!integration) return callback();
	integration.stopWorker();
	const result = callback();
	if (node_util.types.isPromise(result)) return result.finally(() => integration.startWorker());
	integration.startWorker();
	return result;
}
exports.BugTrackMastraExporter = _bugtrack_server_utils.BugTrackMastraExporter;
exports.BullMQTelemetry = _bugtrack_server_utils.BullMQTelemetry;
exports.NODE_VERSION = NODE_VERSION;
exports.NodeClient = NodeClient;
exports.OpenFeatureIntegrationHook = OpenFeatureIntegrationHookShim;
exports.SDK_VERSION = _bugtrack_core.SDK_VERSION;
exports.SEMANTIC_ATTRIBUTE_BUGTRACK_OP = _bugtrack_core.SEMANTIC_ATTRIBUTE_BUGTRACK_OP;
exports.SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN = _bugtrack_core.SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN;
exports.SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE = _bugtrack_core.SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE;
exports.Scope = _bugtrack_core.Scope;
exports._INTERNAL_normalizeCollectionInterval = _INTERNAL_normalizeCollectionInterval;
exports._INTERNAL_wrapMiddlewareWithNamedSpan = _bugtrack_server_utils.wrapMiddlewareWithNamedSpan;
exports.addBreadcrumb = _bugtrack_core.addBreadcrumb;
exports.addEventProcessor = _bugtrack_core.addEventProcessor;
exports.addIntegration = _bugtrack_core.addIntegration;
exports.addServerTimingTraceHeader = addServerTimingTraceHeader;
exports.amqplibIntegration = _bugtrack_server_utils.amqplibIntegration;
exports.anrIntegration = anrIntegration;
exports.anthropicAIIntegration = _bugtrack_server_utils.anthropicAIIntegration;
exports.awsIntegration = _bugtrack_server_utils.awsIntegration;
exports.awsLambdaWebIntegration = awsLambdaWebIntegration;
exports.bindScopeToEmitter = _bugtrack_core.bindScopeToEmitter;
exports.buildLaunchDarklyFlagUsedHandler = buildLaunchDarklyFlagUsedHandlerShim;
exports.captureCheckIn = _bugtrack_core.captureCheckIn;
exports.captureConsoleIntegration = _bugtrack_core.captureConsoleIntegration;
exports.captureEvent = _bugtrack_core.captureEvent;
exports.captureException = _bugtrack_core.captureException;
exports.captureFeedback = _bugtrack_core.captureFeedback;
exports.captureMessage = _bugtrack_core.captureMessage;
exports.captureSession = _bugtrack_core.captureSession;
exports.childProcessIntegration = childProcessIntegration;
exports.clickhouseIntegration = _bugtrack_server_utils.clickhouseIntegration;
exports.close = _bugtrack_core.close;
exports.consoleIntegration = consoleIntegration;
exports.consoleLoggingIntegration = _bugtrack_core.consoleLoggingIntegration;
exports.contextLinesIntegration = contextLinesIntegration;
exports.continueTrace = _bugtrack_core.continueTrace;
exports.createBugTrackWinstonTransport = _bugtrack_server_utils.createBugTrackWinstonTransport;
exports.createConsolaReporter = _bugtrack_core.createConsolaReporter;
exports.createFlueInstrumentation = _bugtrack_server_utils.createFlueInstrumentation;
exports.createGetModuleFromFilename = _bugtrack_server_utils.createGetModuleFromFilename;
exports.createLangChainCallbackHandler = _bugtrack_server_utils.createLangChainCallbackHandler;
exports.createTransport = _bugtrack_core.createTransport;
exports.cron = _bugtrack_server_utils.cron;
exports.cronJobIntegration = _bugtrack_server_utils.cronJobIntegration;
exports.dataloaderIntegration = _bugtrack_server_utils.dataloaderIntegration;
exports.dedupeIntegration = _bugtrack_core.dedupeIntegration;
exports.defaultStackParser = defaultStackParser;
exports.disableAnrDetectionForCallback = disableAnrDetectionForCallback;
exports.endSession = _bugtrack_core.endSession;
exports.eveConversationHook = _bugtrack_server_utils.eveConversationHook;
exports.eveInstrumentation = eveInstrumentation;
exports.eveIntegration = _bugtrack_server_utils.eveIntegration;
exports.eventFiltersIntegration = _bugtrack_core.eventFiltersIntegration;
exports.experimentalReportSdkConfigIntegration = _bugtrack_core.experimentalReportSdkConfigIntegration;
exports.expressErrorHandler = _bugtrack_server_utils.expressErrorHandler;
exports.expressIntegration = _bugtrack_server_utils.expressIntegration;
exports.extraErrorDataIntegration = _bugtrack_core.extraErrorDataIntegration;
exports.fastifyIntegration = _bugtrack_server_utils.fastifyIntegration;
exports.featureFlagsIntegration = _bugtrack_core.featureFlagsIntegration;
exports.firebaseIntegration = _bugtrack_server_utils.firebaseIntegration;
exports.flush = _bugtrack_core.flush;
exports.fsIntegration = fsIntegration;
exports.functionToStringIntegration = _bugtrack_core.functionToStringIntegration;
exports.genericPoolIntegration = _bugtrack_server_utils.genericPoolIntegration;
exports.getActiveSpan = _bugtrack_core.getActiveSpan;
exports.getAutoPerformanceIntegrations = getAutoPerformanceIntegrations;
exports.getBugTrackRelease = getBugTrackRelease;
exports.getClient = _bugtrack_core.getClient;
exports.getCurrentScope = _bugtrack_core.getCurrentScope;
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.getDefaultIntegrationsWithoutPerformance = getDefaultIntegrationsWithoutPerformance;
exports.getGlobalScope = _bugtrack_core.getGlobalScope;
exports.getHttpAgent = getHttpAgent;
exports.getInstrumentedModuleNames = _bugtrack_server_utils.getInstrumentedModuleNames;
exports.getIsolationScope = _bugtrack_core.getIsolationScope;
exports.getOtlpTracesEndpoint = _bugtrack_server_utils.getOtlpTracesEndpoint;
exports.getRootSpan = _bugtrack_core.getRootSpan;
exports.getSpanDescendants = _bugtrack_core.getSpanDescendants;
exports.getSpanStatusFromHttpCode = _bugtrack_core.getSpanStatusFromHttpCode;
exports.getTraceData = _bugtrack_core.getTraceData;
exports.getTraceMetaTags = _bugtrack_core.getTraceMetaTags;
exports.getTunnelPath = _bugtrack_core.getTunnelPath;
exports.googleGenAIIntegration = _bugtrack_server_utils.googleGenAIIntegration;
exports.graphqlIntegration = _bugtrack_server_utils.graphqlIntegration;
exports.groqIntegration = _bugtrack_server_utils.groqIntegration;
exports.growthbookIntegration = growthbookIntegrationShim;
exports.handleTunnelRequest = _bugtrack_core.handleTunnelRequest;
exports.handleTunnelRequestIfMatched = _bugtrack_core_server.handleTunnelRequestIfMatched;
exports.hapiIntegration = _bugtrack_server_utils.hapiIntegration;
exports.honoIntegration = _bugtrack_server_utils.honoIntegration;
exports.honoMiddleware = _bugtrack_server_utils.honoMiddleware;
exports.httpHeadersToSpanAttributes = _bugtrack_core.httpHeadersToSpanAttributes;
exports.httpIntegration = httpIntegration;
exports.httpServerIntegration = httpServerIntegration;
exports.httpServerSpansIntegration = httpServerSpansIntegration;
exports.init = init;
exports.initOpenTelemetry = initOpenTelemetry;
exports.initWithoutDefaultIntegrations = initWithoutDefaultIntegrations;
exports.instrumentAnthropicAiClient = _bugtrack_server_utils.instrumentAnthropicAiClient;
exports.instrumentCreateReactAgent = _bugtrack_server_utils.instrumentCreateReactAgent;
exports.instrumentGoogleGenAIClient = _bugtrack_server_utils.instrumentGoogleGenAIClient;
exports.instrumentLangChainEmbeddings = _bugtrack_server_utils.instrumentLangChainEmbeddings;
exports.instrumentMistralAiClient = _bugtrack_server_utils.instrumentMistralAiClient;
exports.instrumentOpenAiClient = _bugtrack_server_utils.instrumentOpenAiClient;
exports.instrumentPostgresJsSql = _bugtrack_server_utils.instrumentPostgresJsSql;
exports.instrumentStateGraph = _bugtrack_server_utils.instrumentStateGraph;
exports.instrumentStateGraphCompile = _bugtrack_server_utils.instrumentStateGraphCompile;
exports.instrumentSupabaseClient = _bugtrack_core.instrumentSupabaseClient;
exports.instrumentTypeSafeClient = _bugtrack_server_utils.instrumentTypeSafeClient;
exports.isEnabled = _bugtrack_core.isEnabled;
exports.isInitialized = _bugtrack_core.isInitialized;
exports.isTunnelRequest = _bugtrack_core_server.isTunnelRequest;
exports.kafkaIntegration = _bugtrack_server_utils.kafkaIntegration;
exports.knexIntegration = _bugtrack_server_utils.knexIntegration;
exports.koaIntegration = _bugtrack_server_utils.koaIntegration;
exports.langChainIntegration = _bugtrack_server_utils.langChainIntegration;
exports.langGraphIntegration = _bugtrack_server_utils.langGraphIntegration;
exports.lastEventId = _bugtrack_core.lastEventId;
exports.launchDarklyIntegration = launchDarklyIntegrationShim;
exports.linkedErrorsIntegration = _bugtrack_core.linkedErrorsIntegration;
exports.localVariablesIntegration = localVariablesIntegration;
exports.logger = logger;
exports.lruMemoizerIntegration = _bugtrack_server_utils.lruMemoizerIntegration;
exports.makeNodeTransport = makeNodeTransport;
exports.mastraIntegration = _bugtrack_server_utils.mastraIntegration;
exports.mcpServerIntegration = _bugtrack_server_utils.mcpServerIntegration;
exports.metrics = _bugtrack_core.metrics;
exports.mistralAIIntegration = _bugtrack_server_utils.mistralAIIntegration;
exports.moduleMetadataIntegration = _bugtrack_core.moduleMetadataIntegration;
exports.modulesIntegration = modulesIntegration;
exports.mongoIntegration = _bugtrack_server_utils.mongoIntegration;
exports.mongooseIntegration = _bugtrack_server_utils.mongooseIntegration;
exports.mysql2Integration = _bugtrack_server_utils.mysql2Integration;
exports.mysqlIntegration = _bugtrack_server_utils.mysqlIntegration;
exports.nativeNodeFetchIntegration = nativeNodeFetchIntegration;
exports.neonIntegration = _bugtrack_server_utils.neonIntegration;
exports.nitroIntegration = _bugtrack_server_utils.nitroIntegration;
exports.nodeContextIntegration = nodeContextIntegration;
exports.nodeCronIntegration = _bugtrack_server_utils.nodeCronIntegration;
exports.nodeRuntimeMetricsIntegration = nodeRuntimeMetricsIntegration;
exports.nodeScheduleIntegration = _bugtrack_server_utils.nodeScheduleIntegration;
exports.onUncaughtExceptionIntegration = onUncaughtExceptionIntegration;
exports.onUnhandledRejectionIntegration = onUnhandledRejectionIntegration;
exports.openAIIntegration = _bugtrack_server_utils.openAIIntegration;
exports.openFeatureIntegration = openFeatureIntegrationShim;
exports.openRouterIntegration = _bugtrack_server_utils.openRouterIntegration;
exports.openTelemetryIntegration = _bugtrack_server_utils.openTelemetryIntegration;
exports.orpcIntegration = _bugtrack_server_utils.orpcIntegration;
exports.parameterize = _bugtrack_core.parameterize;
exports.piAiIntegration = _bugtrack_server_utils.piAiIntegration;
exports.piDurableIntegration = _bugtrack_server_utils.piDurableIntegration;
exports.pinoIntegration = _bugtrack_server_utils.pinoIntegration;
exports.postgresIntegration = _bugtrack_server_utils.postgresIntegration;
exports.postgresJsIntegration = _bugtrack_server_utils.postgresJsIntegration;
exports.prismaIntegration = _bugtrack_server_utils.prismaIntegration;
exports.processSessionIntegration = processSessionIntegration;
exports.profiler = _bugtrack_core.profiler;
exports.redisIntegration = _bugtrack_server_utils.redisIntegration;
exports.requestDataIntegration = _bugtrack_core.requestDataIntegration;
exports.rewriteFramesIntegration = _bugtrack_core.rewriteFramesIntegration;
exports.serveTunnelIntegration = serveTunnelIntegration;
exports.setAttribute = _bugtrack_core.setAttribute;
exports.setAttributes = _bugtrack_core.setAttributes;
exports.setContext = _bugtrack_core.setContext;
exports.setConversationId = _bugtrack_core.setConversationId;
exports.setCurrentClient = _bugtrack_core.setCurrentClient;
exports.setExtra = _bugtrack_core.setExtra;
exports.setExtras = _bugtrack_core.setExtras;
exports.setHttpStatus = _bugtrack_core.setHttpStatus;
exports.setMeasurement = _bugtrack_core.setMeasurement;
exports.setOpenTelemetryContextAsyncContextStrategy = _bugtrack_opentelemetry.setOpenTelemetryContextAsyncContextStrategy;
exports.setTag = _bugtrack_core.setTag;
exports.setTags = _bugtrack_core.setTags;
exports.setUser = _bugtrack_core.setUser;
exports.setupExpressErrorHandler = _bugtrack_server_utils.setupExpressErrorHandler;
exports.setupFastifyErrorHandler = _bugtrack_server_utils.setupFastifyErrorHandler;
exports.setupHapiErrorHandler = _bugtrack_server_utils.setupHapiErrorHandler;
exports.setupKoaErrorHandler = setupKoaErrorHandler;
exports.spanStreamingIntegration = _bugtrack_core.spanStreamingIntegration;
exports.spanToBaggageHeader = _bugtrack_core.spanToBaggageHeader;
exports.spanToJSON = _bugtrack_core.spanToJSON;
exports.spanToStaticSpanJSON = _bugtrack_core.spanToStaticSpanJSON;
exports.spanToTraceHeader = _bugtrack_core.spanToTraceHeader;
exports.spotlightIntegration = spotlightIntegration;
exports.startInactiveSpan = _bugtrack_core.startInactiveSpan;
exports.startNewTrace = _bugtrack_core.startNewTrace;
exports.startSession = _bugtrack_core.startSession;
exports.startSpan = _bugtrack_core.startSpan;
exports.startSpanManual = _bugtrack_core.startSpanManual;
exports.statsigIntegration = statsigIntegrationShim;
exports.supabaseIntegration = _bugtrack_core.supabaseIntegration;
exports.suppressTracing = _bugtrack_core.suppressTracing;
exports.systemErrorIntegration = systemErrorIntegration;
exports.tanstackAIIntegration = _bugtrack_server_utils.tanstackAIIntegration;
exports.tediousIntegration = _bugtrack_server_utils.tediousIntegration;
exports.togetherAIIntegration = _bugtrack_server_utils.togetherAIIntegration;
exports.trpcMiddleware = _bugtrack_core_server.trpcMiddleware;
exports.typesafeIntegration = _bugtrack_server_utils.typesafeIntegration;
exports.unleashIntegration = unleashIntegrationShim;
exports.updateSpanName = _bugtrack_core.updateSpanName;
exports.vercelAIIntegration = _bugtrack_server_utils.vercelAIIntegration;
exports.winterCGHeadersToDict = _bugtrack_core.winterCGHeadersToDict;
exports.withActiveSpan = _bugtrack_core.withActiveSpan;
exports.withIsolationScope = _bugtrack_core.withIsolationScope;
exports.withMonitor = _bugtrack_core.withMonitor;
exports.withScope = _bugtrack_core.withScope;
exports.withStaticSpan = _bugtrack_core.withStaticSpan;
exports.withStreamedSpan = _bugtrack_core.withStreamedSpan;
exports.workerThreadsIntegration = workerThreadsIntegration;
exports.wrapMcpServerWithBugTrack = _bugtrack_core_server.wrapMcpServerWithBugTrack;
exports.zodErrorsIntegration = _bugtrack_core.zodErrorsIntegration;

//# sourceMappingURL=index.js.map