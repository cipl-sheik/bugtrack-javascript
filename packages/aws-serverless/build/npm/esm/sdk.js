import { debug } from "@bugtrack/core";
import { captureException, captureMessage, flush, getCurrentScope as getCurrentScope$1, withIsolationScope, withScope } from "@bugtrack/node";
import { performance } from "perf_hooks";
import { types } from "util";
import { DEBUG_BUILD } from "./debug-build.js";
import { handleStreamingTunnelEvent, handleTunnelEvent } from "./tunnel.js";
import { markEventUnhandled } from "./utils.js";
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
			const scope = getCurrentScope$1();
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
			const scope = getCurrentScope$1();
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
export { AWS_HANDLER_HIGHWATERMARK_SYMBOL, AWS_HANDLER_STREAMING_RESPONSE, AWS_HANDLER_STREAMING_SYMBOL, isStreamingHandler, wrapHandler };

//# sourceMappingURL=sdk.js.map