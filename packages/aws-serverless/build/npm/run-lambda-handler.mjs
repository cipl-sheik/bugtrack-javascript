import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import * as fs from "node:fs";
import * as path from "node:path";
import { SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK, SPAN_STATUS_ERROR, addExceptionMechanism, continueTrace, debug, filterCollectedUrl, filterCollectedUrlQuery, getClient, hasSpanStreamingEnabled, isPlainObject, isString, startSpanManual } from "@bugtrack/core";
import { captureException, captureMessage, flush, getCurrentScope, withIsolationScope, withScope } from "@bugtrack/node";
import { BUGTRACK_KIND, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CLIENT_ADDRESS, CLOUD_ACCOUNT_ID, CLOUD_PLATFORM, CLOUD_PROVIDER, CLOUD_RESOURCE_ID, FAAS_COLDSTART, FAAS_INVOCATION_ID, FAAS_NAME, FAAS_TRIGGER, HTTP_REQUEST_METHOD, HTTP_RESPONSE_STATUS_CODE, HTTP_ROUTE, NETWORK_PROTOCOL_NAME, NETWORK_PROTOCOL_VERSION, SERVER_ADDRESS, SERVER_PORT, URL_FULL, URL_PATH, URL_QUERY, URL_SCHEME, USER_AGENT_ORIGINAL } from "@bugtrack/conventions/attributes";
import { getClientIPAddress, handleServedTunnelRequest, isServedTunnelRequest, pickForwardedHeaders } from "@bugtrack/core/server";
import { FUNCTION_AWS } from "@bugtrack/conventions/op";
import { performance } from "perf_hooks";
import { types } from "util";
// src/handlerResolution.ts
/**
* Parses a Lambda handler string (`<module-root>/<module>.<function-path>`) the same way
* the AWS Lambda runtime interface client does: the module name is the part of the
* basename up to the first dot, the function path is everything after it (and may itself
* contain dots for nested exports).
*
* @see https://github.com/aws/aws-lambda-nodejs-runtime-interface-client/blob/main/src/UserFunction.js
*/
function parseHandlerString(handlerString) {
	const basename = path.basename(handlerString);
	const moduleRoot = handlerString.substring(0, handlerString.length - basename.length);
	const match = basename.match(/^([^.]*)\.(.*)$/);
	if (!match?.[1] || !match[2]) return;
	return {
		moduleRoot,
		moduleName: match[1],
		functionPath: match[2]
	};
}
/**
* Resolves the handler module to a concrete file, mirroring the AWS Lambda runtime's
* probing order: extensionless file, then `.js` (ESM only when the nearest `package.json`
* declares `"type": "module"`), then `.mjs`, then `.cjs`.
*
* Extensionless files are always CJS: the runtime `require()`s them unconditionally,
* before its `"type": "module"` check (which only affects `.js` files), and Node cannot
* `import()` a file without an extension anyway.
*/
function resolveHandlerFile(taskRoot, moduleRoot, moduleName) {
	const basePath = path.resolve(taskRoot, moduleRoot, moduleName);
	if (isFile(basePath)) return {
		file: basePath,
		format: "cjs"
	};
	if (isFile(`${basePath}.js`)) return {
		file: `${basePath}.js`,
		format: hasTypeModulePackageJson(path.dirname(basePath)) ? "esm" : "cjs"
	};
	if (isFile(`${basePath}.mjs`)) return {
		file: `${basePath}.mjs`,
		format: "esm"
	};
	if (isFile(`${basePath}.cjs`)) return {
		file: `${basePath}.cjs`,
		format: "cjs"
	};
}
function isFile(filePath) {
	try {
		return fs.statSync(filePath).isFile();
	} catch {
		return false;
	}
}
/**
* Walks up from `dir` looking for the nearest `package.json`, mirroring the AWS runtime's
* ESM detection. The walk stops at the filesystem root or a `node_modules` boundary.
*/
function hasTypeModulePackageJson(dir) {
	let current = dir;
	while (true) {
		const packageJsonPath = path.join(current, "package.json");
		if (isFile(packageJsonPath)) try {
			return JSON.parse(fs.readFileSync(packageJsonPath, "utf-8")).type === "module";
		} catch {
			return false;
		}
		const parent = path.dirname(current);
		if (parent === current || path.basename(current) === "node_modules") return false;
		current = parent;
	}
}
// src/debug-build.ts
/**
* This serves as a build time flag that will be true by default, but false in non-debug builds or if users replace `__BUGTRACK_DEBUG__` in their generated code.
*
* ATTENTION: This constant must never cross package boundaries (i.e. be exported) to guarantee that it can be used for tree shaking.
*/
const DEBUG_BUILD = typeof __BUGTRACK_DEBUG__ === "undefined" || __BUGTRACK_DEBUG__;
// src/httpEventAttributes.ts
const DEFAULT_PORTS = {
	http: "80",
	https: "443"
};
/**
* Builds the request attributes `http.server` spans have for invocations triggered by an HTTP event
* (Lambda Function URLs, API Gateway REST and HTTP APIs, ALB).
*/
function getHttpRequestAttributes(event, client) {
	const format = getPayloadFormat(event);
	if (!format) return {};
	const httpEvent = event;
	const isV2 = format === "2.0";
	const requestContext = httpEvent.requestContext || {};
	const headers = getHeaders(httpEvent);
	const { http, identity } = requestContext;
	const scheme = getHeader(headers, "x-forwarded-proto");
	const forwardedPort = getHeader(headers, "x-forwarded-port");
	const port = Number(forwardedPort);
	const path = isV2 ? httpEvent.rawPath || http?.path : httpEvent.path;
	const query = isV2 ? httpEvent.rawQueryString : getQueryFromParameters(httpEvent, !!requestContext.elb);
	const clientAddress = client?.getDataCollectionOptions().userInfo ? getClientIPAddress(headers) || http?.sourceIp || identity?.sourceIp || void 0 : void 0;
	return {
		[FAAS_TRIGGER]: "http",
		[HTTP_REQUEST_METHOD]: (http?.method || httpEvent.httpMethod)?.toUpperCase(),
		[HTTP_ROUTE]: isV2 ? getPayloadFormatV2Route(httpEvent) : getPayloadFormatV1Route(httpEvent),
		[URL_FULL]: filterCollectedUrl(getFullUrl(scheme, getHeader(headers, "host"), forwardedPort, path, query), client),
		[URL_PATH]: path,
		[URL_QUERY]: filterCollectedUrlQuery(query, client),
		[URL_SCHEME]: scheme,
		[SERVER_ADDRESS]: requestContext.domainName || getHeader(headers, "host")?.replace(/:\d+$/, ""),
		[SERVER_PORT]: Number.isInteger(port) && port > 0 ? port : void 0,
		[CLIENT_ADDRESS]: clientAddress,
		[USER_AGENT_ORIGINAL]: http?.userAgent || identity?.userAgent || getHeader(headers, "user-agent"),
		[NETWORK_PROTOCOL_NAME]: "http",
		[NETWORK_PROTOCOL_VERSION]: (http?.protocol || requestContext.protocol)?.match(/^HTTP\/(.+)$/i)?.[1]
	};
}
/**
* Builds the response attributes for an invocation triggered by an HTTP event, based on what the handler returned.
*/
function getHttpResponseAttributes(event, result) {
	const format = getPayloadFormat(event);
	if (!format) return {};
	const statusCode = isPlainObject(result) ? result.statusCode : void 0;
	if (statusCode != null) {
		const code = Number(statusCode);
		return Number.isInteger(code) && code > 0 ? { [HTTP_RESPONSE_STATUS_CODE]: code } : {};
	}
	return format === "2.0" && result !== void 0 ? { [HTTP_RESPONSE_STATUS_CODE]: 200 } : {};
}
function getPayloadFormat(event) {
	if (!isPlainObject(event)) return;
	const httpEvent = event;
	if (httpEvent.version === "2.0" && typeof httpEvent.requestContext?.http?.method === "string") return "2.0";
	return typeof httpEvent.httpMethod === "string" ? "1.0" : void 0;
}
function getPayloadFormatV2Route(event) {
	return event.routeKey && event.routeKey !== "$default" ? event.routeKey.replace(/^\S+\s+/, "") : void 0;
}
function getPayloadFormatV1Route(event) {
	return event.version === void 0 ? event.resource : void 0;
}
function getQueryFromParameters(event, isEncoded) {
	const encode = isEncoded ? (value) => value : encodeURIComponent;
	const pairs = [];
	if (event.multiValueQueryStringParameters) for (const [key, values] of Object.entries(event.multiValueQueryStringParameters)) for (const value of values || []) pairs.push(`${encode(key)}=${encode(value)}`);
	else if (event.queryStringParameters) for (const [key, value] of Object.entries(event.queryStringParameters)) pairs.push(`${encode(key)}=${encode(value ?? "")}`);
	return pairs.length ? pairs.join("&") : void 0;
}
function getFullUrl(scheme, host, port, path, query) {
	if (!scheme || !host || !path) return;
	return `${scheme}://${host}${port && port !== DEFAULT_PORTS[scheme] && !/:\d+$/.test(host) ? `:${port}` : ""}${path}${query ? `?${query}` : ""}`;
}
function getHeaders(event) {
	const headers = { ...event.headers };
	for (const [name, values] of Object.entries(event.multiValueHeaders || {})) if (values?.length && getHeader(headers, name.toLowerCase()) === void 0) headers[name] = values.join(", ");
	return headers;
}
function getHeader(headers, name) {
	for (const key in headers) if (key.toLowerCase() === name) return headers[key];
}
// src/requestSpanOptions.ts
/**
* Builds the options for the `function.aws` transaction started for each invocation.
*/
function getRequestSpanOptions(event, context, requestIsColdStart) {
	const client = getClient();
	const functionName = getFunctionName(context);
	return {
		name: client && hasSpanStreamingEnabled(client) ? functionName || SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK : context.functionName,
		attributes: {
			[BUGTRACK_OP]: FUNCTION_AWS,
			[BUGTRACK_ORIGIN]: "auto.function.aws_serverless",
			[BUGTRACK_SEGMENT_NAME_SOURCE]: "component",
			[BUGTRACK_KIND]: "server",
			[FAAS_INVOCATION_ID]: context.awsRequestId,
			[CLOUD_RESOURCE_ID]: context.invokedFunctionArn,
			[CLOUD_ACCOUNT_ID]: extractAccountId(context.invokedFunctionArn),
			[CLOUD_PROVIDER]: "aws",
			[CLOUD_PLATFORM]: "aws_lambda",
			[FAAS_NAME]: functionName,
			[FAAS_COLDSTART]: requestIsColdStart,
			...getHttpRequestAttributes(event, client)
		}
	};
}
/**
* Resolves the name of the currently executing Lambda function.
*
* The runtime always populates `context.functionName`; `AWS_LAMBDA_FUNCTION_NAME` covers custom
* runtimes and local emulators that only partially fill in the invocation context.
*/
function getFunctionName(context) {
	return context.functionName || process.env.AWS_LAMBDA_FUNCTION_NAME || void 0;
}
function extractAccountId(arn) {
	const parts = arn.split(":");
	if (parts.length >= 5) return parts[4];
}
// src/tunnel.ts
/**
* Answers a managed tunnel request that came in as an HTTP event, before the handler runs. Lambda runs no HTTP server,
* so `wrapHandler` answers it from the handler invocation. Returns `undefined` for every other event.
*
* It never throws. Until a request is claimed, a failure hands the event to the handler. Once claimed, it ends in a
* 500 instead, or a 502 when BugTrack's answer breaks off.
*/
function handleTunnelEvent(event) {
	const request = toTunnelRequest(event);
	if (!request) return;
	const handled = handleServedTunnelRequest(request);
	if (!handled) return;
	const httpEvent = event;
	return handled.then(async (response) => {
		const body = await response.text().catch(() => void 0);
		if (body === void 0) return {
			statusCode: 502,
			body: "",
			isBase64Encoded: false
		};
		return toHttpResult(response, body, !!httpEvent.multiValueHeaders);
	}).catch(() => ({
		statusCode: 500,
		body: "",
		isBase64Encoded: false
	}));
}
/**
* Answers a managed tunnel request for a streaming handler, writing the answer to its response stream. Returns
* `undefined` for every other event, or when the runtime has no `awslambda.HttpResponseStream`.
*/
function handleStreamingTunnelEvent(event, responseStream) {
	if (typeof awslambda === "undefined" || !awslambda?.HttpResponseStream) return;
	const request = toTunnelRequest(event);
	const handled = request && handleServedTunnelRequest(request);
	if (!handled) return;
	return handled.then(async (response) => {
		const body = await response.arrayBuffer().catch(() => void 0);
		if (!body) {
			awslambda.HttpResponseStream.from(responseStream, {
				statusCode: 502,
				headers: {}
			}).end();
			return;
		}
		awslambda.HttpResponseStream.from(responseStream, {
			statusCode: response.status,
			headers: pickForwardedHeaders(response)
		}).end(new Uint8Array(body));
	}).catch((error) => {
		DEBUG_BUILD && debug.error("BugTrack tunnel: failed to answer a streaming tunnel request", error);
		try {
			awslambda?.HttpResponseStream.from(responseStream, {
				statusCode: 500,
				headers: {}
			}).end();
		} catch {
			responseStream.end();
		}
	});
}
/**
* Builds a `Request` from an HTTP event that targets the tunnel, or returns `undefined`. Matches on the method and
* path first, so no other event's body gets decoded.
*/
function toTunnelRequest(event) {
	try {
		if (!event || typeof event !== "object") return;
		const httpEvent = event;
		const method = httpEvent.requestContext?.http?.method ?? httpEvent.httpMethod;
		const paths = typeof httpEvent.rawPath === "string" ? [`${httpEvent.rawPath}${httpEvent.rawQueryString ? `?${httpEvent.rawQueryString}` : ""}`] : [httpEvent.requestContext?.path, httpEvent.path];
		const path = method && paths.find((candidate) => candidate && isServedTunnelRequest({
			method,
			url: candidate
		}));
		if (!method || !path) return;
		const headers = new Headers();
		for (const [name, value] of Object.entries(httpEvent.headers ?? {})) if (value !== void 0) headers.set(name, value);
		for (const [name, values] of Object.entries(httpEvent.multiValueHeaders ?? {})) if (values?.length && !headers.has(name)) headers.set(name, values.join(", "));
		const body = httpEvent.body ? httpEvent.isBase64Encoded ? Uint8Array.from(atob(httpEvent.body), (char) => char.charCodeAt(0)) : new TextEncoder().encode(httpEvent.body) : /* @__PURE__ */ new Uint8Array(0);
		headers.set("content-length", String(body.length));
		return new Request(`https://${headers.get("host") || "localhost"}${path}`, {
			method,
			headers,
			body
		});
	} catch (error) {
		DEBUG_BUILD && debug.error("BugTrack tunnel: failed to read a Lambda event", error);
		return;
	}
}
function toHttpResult(response, body, multiValueHeaders) {
	const headers = pickForwardedHeaders(response);
	return {
		statusCode: response.status,
		...multiValueHeaders ? { multiValueHeaders: Object.fromEntries(Object.entries(headers).map(([name, value]) => [name, [value]])) } : { headers },
		body,
		isBase64Encoded: false
	};
}
// src/utils.ts
/**
* Marks an event as unhandled by adding a span processor to the passed scope.
*/
function markEventUnhandled(scope, type) {
	scope.addEventProcessor((event) => {
		addExceptionMechanism(event, {
			handled: false,
			type
		});
		return event;
	});
	return scope;
}
/**
* Extracts bugtrack trace data from the handler `context` if available and falls
* back to the `event`.
*
* When instrumenting the Lambda function with BugTrack, the bugtrack trace data
* is placed on `context.clientContext.custom`. Users are free to modify context
* tho and provide this data via `event` or `context`.
*/
function getAwsTraceData(event, context) {
	const headers = event.headers || {};
	const traceData = {
		"bugtrack-trace": headers["bugtrack-trace"],
		baggage: headers.baggage
	};
	if (context?.clientContext?.custom) {
		const customContext = context.clientContext.custom;
		const bugtrackTrace = isString(customContext["bugtrack-trace"]) ? customContext["bugtrack-trace"] : void 0;
		if (bugtrackTrace) {
			traceData["bugtrack-trace"] = bugtrackTrace;
			traceData.baggage = isString(customContext.baggage) ? customContext.baggage : void 0;
		}
	}
	return traceData;
}
// src/sdk.ts
const { isPromise } = types;
/** */
function isPromiseAllSettledResult(result) {
	return result.every((v) => v != null && typeof v === "object" && Object.prototype.hasOwnProperty.call(v, "status") && (Object.prototype.hasOwnProperty.call(v, "value") || Object.prototype.hasOwnProperty.call(v, "reason")));
}
/** */
function getRejectedReasons(results) {
	return results.reduce((rejected, result) => {
		if (result.status === "rejected" && result.reason) rejected.push(result.reason);
		return rejected;
	}, []);
}
/**
* Tries to invoke context.getRemainingTimeInMillis if not available returns 0
* Some environments use AWS lambda but don't support this function
* @param context
*/
function tryGetRemainingTimeInMillis(context) {
	return typeof context.getRemainingTimeInMillis === "function" ? context.getRemainingTimeInMillis() : 0;
}
/**
* Adds additional information from the environment and AWS Context to the BugTrack Scope.
*
* @param scope Scope that should be enhanced
* @param context AWS Lambda context that will be used to extract some part of the data
* @param startTime performance.now() when wrapHandler was invoked
*/
function enhanceScopeWithEnvironmentData(scope, context, startTime) {
	scope.setContext("aws.lambda", {
		aws_request_id: context.awsRequestId,
		function_name: context.functionName,
		function_version: context.functionVersion,
		invoked_function_arn: context.invokedFunctionArn,
		execution_duration_in_millis: performance.now() - startTime,
		remaining_time_in_millis: tryGetRemainingTimeInMillis(context),
		"sys.argv": process.argv
	});
	scope.setContext("aws.cloudwatch.logs", {
		log_group: context.logGroupName,
		log_stream: context.logStreamName,
		url: `https://console.aws.amazon.com/cloudwatch/home?region=${process.env.AWS_REGION}#logsV2:log-groups/log-group/${encodeURIComponent(context.logGroupName)}/log-events/${encodeURIComponent(context.logStreamName)}?filterPattern="${context.awsRequestId}"`
	});
}
function setupTimeoutWarning(context, options) {
	const configuredTimeout = Math.ceil(tryGetRemainingTimeInMillis(context) / 1e3);
	const configuredTimeoutMinutes = Math.floor(configuredTimeout / 60);
	const configuredTimeoutSeconds = configuredTimeout % 60;
	const humanReadableTimeout = configuredTimeoutMinutes > 0 ? `${configuredTimeoutMinutes}m${configuredTimeoutSeconds}s` : `${configuredTimeoutSeconds}s`;
	if (options.captureTimeoutWarning) {
		const timeoutWarningDelay = tryGetRemainingTimeInMillis(context) - options.timeoutWarningLimit;
		return setTimeout(() => {
			withScope((scope) => {
				scope.setTag("timeout", humanReadableTimeout);
				captureMessage(`Possible function timeout: ${context.functionName}`, "warning");
			});
		}, timeoutWarningDelay);
	}
}
const AWS_HANDLER_HIGHWATERMARK_SYMBOL = Symbol.for("aws.lambda.runtime.handler.streaming.highWaterMark");
const AWS_HANDLER_STREAMING_SYMBOL = Symbol.for("aws.lambda.runtime.handler.streaming");
const AWS_HANDLER_STREAMING_RESPONSE = "response";
function isStreamingHandler(handler) {
	return handler[AWS_HANDLER_STREAMING_SYMBOL] === AWS_HANDLER_STREAMING_RESPONSE;
}
/**
* Wraps a lambda handler adding it error capture and tracing capabilities.
*
* @param handler Handler
* @param options Options
* @returns Handler
*/
function wrapHandler(handler, wrapOptions = {}) {
	const START_TIME = performance.now();
	const options = {
		flushTimeout: 2e3,
		callbackWaitsForEmptyEventLoop: false,
		captureTimeoutWarning: true,
		timeoutWarningLimit: 500,
		captureAllSettledReasons: false,
		...wrapOptions
	};
	if (isStreamingHandler(handler)) return wrapStreamingHandler(handler, options, START_TIME);
	const asyncHandler = handler.length > 2 ? (event, context) => new Promise((resolve, reject) => {
		const rv = handler(event, context, (error, result) => {
			if (error === null || error === void 0) resolve(result);
			else reject(error);
		});
		if (isPromise(rv)) rv.then(resolve, reject);
	}) : handler;
	return async (event, context) => {
		const tunnelResult = handleTunnelEvent(event);
		if (tunnelResult) return tunnelResult;
		context.callbackWaitsForEmptyEventLoop = options.callbackWaitsForEmptyEventLoop;
		async function processResult() {
			const timeoutWarningTimer = setupTimeoutWarning(context, options);
			const scope = getCurrentScope();
			let rv;
			try {
				enhanceScopeWithEnvironmentData(scope, context, START_TIME);
				rv = await asyncHandler(event, context);
				if (options.captureAllSettledReasons && Array.isArray(rv) && isPromiseAllSettledResult(rv)) getRejectedReasons(rv).forEach((exception) => {
					captureException(exception, (scope) => markEventUnhandled(scope, "auto.function.aws_serverless.promise"));
				});
			} catch (e) {
				captureException(e, (scope) => markEventUnhandled(scope, "auto.function.aws_serverless.handler"));
				throw e;
			} finally {
				clearTimeout(timeoutWarningTimer);
				await flush(options.flushTimeout).catch((e) => {
					DEBUG_BUILD && debug.error(e);
				});
			}
			return rv;
		}
		return withIsolationScope(async () => {
			return processResult();
		});
	};
}
function wrapStreamingHandler(handler, options, startTime) {
	const wrappedHandler = async (event, responseStream, context) => {
		const tunnelAnswer = handleStreamingTunnelEvent(event, responseStream);
		if (tunnelAnswer) return tunnelAnswer;
		context.callbackWaitsForEmptyEventLoop = options.callbackWaitsForEmptyEventLoop;
		async function processStreamingResult() {
			const timeoutWarningTimer = setupTimeoutWarning(context, options);
			const scope = getCurrentScope();
			try {
				enhanceScopeWithEnvironmentData(scope, context, startTime);
				responseStream.on("error", (error) => {
					captureException(error, (scope) => markEventUnhandled(scope, "auto.function.aws_serverless.stream"));
				});
				return await handler(event, responseStream, context);
			} catch (e) {
				captureException(e, (scope) => markEventUnhandled(scope, "auto.function.aws_serverless.handler"));
				throw e;
			} finally {
				if (timeoutWarningTimer) clearTimeout(timeoutWarningTimer);
				await flush(options.flushTimeout).catch((e) => {
					DEBUG_BUILD && debug.error(e);
				});
			}
		}
		return withIsolationScope(() => processStreamingResult());
	};
	const handlerWithSymbols = handler;
	wrappedHandler[AWS_HANDLER_STREAMING_SYMBOL] = handlerWithSymbols[AWS_HANDLER_STREAMING_SYMBOL];
	wrappedHandler[AWS_HANDLER_HIGHWATERMARK_SYMBOL] = handlerWithSymbols[AWS_HANDLER_HIGHWATERMARK_SYMBOL];
	return wrappedHandler;
}
// src/instrumentHandler.ts
const lambdaMaxInitInMilliseconds = 1e4;
/**
* Wraps a Lambda handler with full auto-instrumentation: a `function.aws`
* transaction that continues incoming traces, plus the scope, error-capture, timeout
* warning, and flushing behavior of {@link wrapHandler}.
*
* This is what the handler shim (`run-lambda-handler.mjs`) applies to the user's
* handler when the `AwsLambda` integration has redirected `_HANDLER`.
*/
function instrumentHandler(original) {
	const patched = getPatchedHandler(original, Date.now() - Math.floor(1e3 * process.uptime()));
	if (isStreamingHandler(original)) {
		const originalWithSymbols = original;
		const patchedWithSymbols = patched;
		patchedWithSymbols[AWS_HANDLER_STREAMING_SYMBOL] = originalWithSymbols[AWS_HANDLER_STREAMING_SYMBOL];
		patchedWithSymbols[AWS_HANDLER_HIGHWATERMARK_SYMBOL] = originalWithSymbols[AWS_HANDLER_HIGHWATERMARK_SYMBOL];
		return wrapHandler(patched);
	}
	return wrapHandler(patched);
}
function getPatchedHandler(original, lambdaStartTime) {
	let requestHandledBefore = false;
	let requestIsColdStart = true;
	function _onRequest() {
		if (requestHandledBefore) requestIsColdStart = false;
		else {
			if (process.env.AWS_LAMBDA_INITIALIZATION_TYPE === "provisioned-concurrency") requestIsColdStart = false;
			else requestIsColdStart = !(Date.now() - lambdaStartTime > lambdaMaxInitInMilliseconds);
			requestHandledBefore = true;
		}
	}
	if (isStreamingHandler(original)) return function patchedStreamingHandler(event, responseStream, context) {
		_onRequest();
		const { "bugtrack-trace": bugtrackTrace, baggage } = getAwsTraceData(event, context);
		return continueTrace({
			bugtrackTrace,
			baggage
		}, () => startSpanManual(getRequestSpanOptions(event, context, requestIsColdStart), (span) => {
			let maybePromise;
			try {
				maybePromise = original.apply(this, [
					event,
					responseStream,
					context
				]);
			} catch (error) {
				captureLambdaError(error);
				endSpan(span, error);
				throw error;
			}
			return handlePromiseResult(span, maybePromise);
		}));
	};
	return function patchedHandler(event, context, callback) {
		_onRequest();
		const { "bugtrack-trace": bugtrackTrace, baggage } = getAwsTraceData(event, context);
		return continueTrace({
			bugtrackTrace,
			baggage
		}, () => startSpanManual(getRequestSpanOptions(event, context, requestIsColdStart), (span) => {
			const wrappedCallback = wrapCallback(callback, span, event);
			let maybePromise;
			try {
				maybePromise = original.apply(this, [
					event,
					context,
					wrappedCallback
				]);
			} catch (error) {
				captureLambdaError(error);
				endSpan(span, error);
				throw error;
			}
			if (original.length > 2 && typeof maybePromise?.then !== "function") return maybePromise;
			return handlePromiseResult(span, maybePromise, event);
		}));
	};
}
function captureLambdaError(err) {
	captureException(err, (scope) => markEventUnhandled(scope, "auto.function.aws_serverless.otel"));
}
function handlePromiseResult(span, maybePromise, event) {
	if (typeof maybePromise?.then === "function") return maybePromise.then((value) => {
		span.setAttributes(getHttpResponseAttributes(event, value));
		endSpan(span, void 0);
		return value;
	}, (err) => {
		captureLambdaError(err);
		endSpan(span, err);
		throw err;
	});
	span.setAttributes(getHttpResponseAttributes(event, maybePromise));
	endSpan(span, void 0);
	return maybePromise;
}
function wrapCallback(original, span, event) {
	return function wrappedCallback(err, res) {
		DEBUG_BUILD && debug.log("executing wrapped lambda callback function");
		if (err) captureLambdaError(err);
		else span.setAttributes(getHttpResponseAttributes(event, res));
		endSpan(span, err);
		return original.apply(this, [err, res]);
	};
}
/**
* Sets the span status on error and ends the span. Unlike the old OTel-based
* instrumentation, this does not force-flush the tracer provider: the surrounding
* `wrapHandler` flushes the client before the invocation result is returned to the
* runtime, and `NodeClient.flush` force-flushes the tracer provider.
*/
function endSpan(span, err) {
	const errMessage = typeof err === "string" ? err : err?.message;
	if (errMessage) span.setStatus({
		code: SPAN_STATUS_ERROR,
		message: errMessage
	});
	span.end();
}
// src/run-lambda-handler.ts
function fail(message) {
	throw new Error(`[BugTrack] Failed to load the Lambda handler: ${message} If this error persists, remove the BugTrack integration and contact us at https://github.com/bugtrack/bugtrack-javascript/issues`);
}
const taskRoot = process.env.LAMBDA_TASK_ROOT;
const originalHandlerString = process.env.BUGTRACK_ORIGINAL_HANDLER;
if (!taskRoot || !originalHandlerString) fail("LAMBDA_TASK_ROOT or BUGTRACK_ORIGINAL_HANDLER is not set.");
const parsedHandler = parseHandlerString(originalHandlerString);
if (!parsedHandler) fail(`"${originalHandlerString}" is not a valid handler string.`);
const resolvedFile = resolveHandlerFile(taskRoot, parsedHandler.moduleRoot, parsedHandler.moduleName);
if (!resolvedFile) fail(`Could not find module "${parsedHandler.moduleName}" for handler "${originalHandlerString}".`);
const handlerModule = resolvedFile.format === "esm" ? await import(pathToFileURL(resolvedFile.file).href) : createRequire(import.meta.url)(resolvedFile.file);
const originalHandler = parsedHandler.functionPath.split(".").reduce((nested, key) => nested?.[key], handlerModule);
if (typeof originalHandler !== "function") fail(`"${parsedHandler.functionPath}" in module "${parsedHandler.moduleName}" is not a function.`);
const handler = instrumentHandler(originalHandler);
export { handler };

//# sourceMappingURL=run-lambda-handler.mjs.map