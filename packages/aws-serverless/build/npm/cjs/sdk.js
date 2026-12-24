let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
let perf_hooks = require("perf_hooks");
let util = require("util");
const require_debug_build = require("./debug-build.js");
const require_tunnel = require("./tunnel.js");
const require_utils = require("./utils.js");
// src/sdk.ts
const { isPromise } = util.types;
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
		execution_duration_in_millis: perf_hooks.performance.now() - startTime,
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
			(0, _bugtrack_node.withScope)((scope) => {
				scope.setTag("timeout", humanReadableTimeout);
				(0, _bugtrack_node.captureMessage)(`Possible function timeout: ${context.functionName}`, "warning");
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
	const START_TIME = perf_hooks.performance.now();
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
		const tunnelResult = require_tunnel.handleTunnelEvent(event);
		if (tunnelResult) return tunnelResult;
		context.callbackWaitsForEmptyEventLoop = options.callbackWaitsForEmptyEventLoop;
		async function processResult() {
			const timeoutWarningTimer = setupTimeoutWarning(context, options);
			const scope = (0, _bugtrack_node.getCurrentScope)();
			let rv;
			try {
				enhanceScopeWithEnvironmentData(scope, context, START_TIME);
				rv = await asyncHandler(event, context);
				if (options.captureAllSettledReasons && Array.isArray(rv) && isPromiseAllSettledResult(rv)) getRejectedReasons(rv).forEach((exception) => {
					(0, _bugtrack_node.captureException)(exception, (scope) => require_utils.markEventUnhandled(scope, "auto.function.aws_serverless.promise"));
				});
			} catch (e) {
				(0, _bugtrack_node.captureException)(e, (scope) => require_utils.markEventUnhandled(scope, "auto.function.aws_serverless.handler"));
				throw e;
			} finally {
				clearTimeout(timeoutWarningTimer);
				await (0, _bugtrack_node.flush)(options.flushTimeout).catch((e) => {
					require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error(e);
				});
			}
			return rv;
		}
		return (0, _bugtrack_node.withIsolationScope)(async () => {
			return processResult();
		});
	};
}
function wrapStreamingHandler(handler, options, startTime) {
	const wrappedHandler = async (event, responseStream, context) => {
		const tunnelAnswer = require_tunnel.handleStreamingTunnelEvent(event, responseStream);
		if (tunnelAnswer) return tunnelAnswer;
		context.callbackWaitsForEmptyEventLoop = options.callbackWaitsForEmptyEventLoop;
		async function processStreamingResult() {
			const timeoutWarningTimer = setupTimeoutWarning(context, options);
			const scope = (0, _bugtrack_node.getCurrentScope)();
			try {
				enhanceScopeWithEnvironmentData(scope, context, startTime);
				responseStream.on("error", (error) => {
					(0, _bugtrack_node.captureException)(error, (scope) => require_utils.markEventUnhandled(scope, "auto.function.aws_serverless.stream"));
				});
				return await handler(event, responseStream, context);
			} catch (e) {
				(0, _bugtrack_node.captureException)(e, (scope) => require_utils.markEventUnhandled(scope, "auto.function.aws_serverless.handler"));
				throw e;
			} finally {
				if (timeoutWarningTimer) clearTimeout(timeoutWarningTimer);
				await (0, _bugtrack_node.flush)(options.flushTimeout).catch((e) => {
					require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error(e);
				});
			}
		}
		return (0, _bugtrack_node.withIsolationScope)(() => processStreamingResult());
	};
	const handlerWithSymbols = handler;
	wrappedHandler[AWS_HANDLER_STREAMING_SYMBOL] = handlerWithSymbols[AWS_HANDLER_STREAMING_SYMBOL];
	wrappedHandler[AWS_HANDLER_HIGHWATERMARK_SYMBOL] = handlerWithSymbols[AWS_HANDLER_HIGHWATERMARK_SYMBOL];
	return wrappedHandler;
}
exports.AWS_HANDLER_HIGHWATERMARK_SYMBOL = AWS_HANDLER_HIGHWATERMARK_SYMBOL;
exports.AWS_HANDLER_STREAMING_RESPONSE = AWS_HANDLER_STREAMING_RESPONSE;
exports.AWS_HANDLER_STREAMING_SYMBOL = AWS_HANDLER_STREAMING_SYMBOL;
exports.isStreamingHandler = isStreamingHandler;
exports.wrapHandler = wrapHandler;

//# sourceMappingURL=sdk.js.map