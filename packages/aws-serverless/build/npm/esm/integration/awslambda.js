import { debug, defineIntegration, getCurrentScope, safeSetSpanJSONAttributes } from "@bugtrack/core";
import { createRequire } from "node:module";
import { DEBUG_BUILD } from "../debug-build.js";
import { parseHandlerString, resolveHandlerFile } from "../handlerResolution.js";
// src/integration/awslambda.ts
const SHIM_MODULE_ID = "@bugtrack/aws-serverless/run-lambda-handler";
function resolveShimFile() {
	try {
		return (0, createRequire(typeof __filename === "string" ? __filename : import.meta.url).resolve)(SHIM_MODULE_ID);
	} catch (error) {
		DEBUG_BUILD && debug.warn(`Could not resolve ${SHIM_MODULE_ID}, not instrumenting the Lambda handler.`, error);
		return;
	}
}
/**
* Redirects the Lambda runtime to a BugTrack handler shim by rewriting the `_HANDLER`
* environment variable. The runtime reads `_HANDLER` only after all `--import`/`--require`
* preloads (and thus `BugTrack.init()`) have run, so it loads the shim instead of the user's
* handler. The shim (`run-lambda-handler.mjs`) then loads the module referenced by
* `BUGTRACK_ORIGINAL_HANDLER`, wraps the user's handler and exports the wrapped version.
*
* Because the shim wraps the handler *value* (whatever the export resolves to), this also
* covers handlers that are re-exported, wrapped (e.g. middy), bundled, or streaming.
*/
function redirectLambdaHandler() {
	const taskRoot = process.env.LAMBDA_TASK_ROOT;
	const handlerString = process.env._HANDLER;
	if (!taskRoot || !handlerString) {
		DEBUG_BUILD && debug.log("Skipping lambda handler redirect: no _HANDLER or LAMBDA_TASK_ROOT.", {
			taskRoot,
			handlerString
		});
		return;
	}
	if (process.env.BUGTRACK_ORIGINAL_HANDLER) {
		DEBUG_BUILD && debug.log("Skipping lambda handler redirect: BUGTRACK_ORIGINAL_HANDLER is already set.");
		return;
	}
	if (handlerString.includes("..")) return;
	const parsedHandler = parseHandlerString(handlerString);
	if (!parsedHandler) {
		DEBUG_BUILD && debug.warn("Invalid handler definition, not instrumenting the Lambda handler.", { handlerString });
		return;
	}
	if (!resolveHandlerFile(taskRoot, parsedHandler.moduleRoot, parsedHandler.moduleName)) {
		DEBUG_BUILD && debug.warn("Could not resolve the Lambda handler file, not instrumenting the Lambda handler.", { handlerString });
		return;
	}
	const shimFile = resolveShimFile();
	if (!shimFile) return;
	process.env.BUGTRACK_ORIGINAL_HANDLER = handlerString;
	process.env._HANDLER = `${shimFile.replace(/\.mjs$/, "")}.handler`;
	DEBUG_BUILD && debug.log("Redirected lambda handler.", {
		originalHandler: handlerString,
		newHandler: process.env._HANDLER
	});
}
const AWS_LAMBDA_CONTEXT_FIELDS = [
	"aws_request_id",
	"function_name",
	"function_version",
	"invoked_function_arn",
	"execution_duration_in_millis",
	"remaining_time_in_millis"
];
const AWS_CLOUDWATCH_CONTEXT_FIELDS = [
	"log_group",
	"log_stream",
	"url"
];
const _awsLambdaIntegration = (() => {
	return {
		name: "AwsLambda",
		setupOnce() {
			redirectLambdaHandler();
		},
		processSegmentSpan(span) {
			const { contexts } = getCurrentScope().getScopeData();
			const awsLambda = contexts["aws.lambda"];
			if (awsLambda) {
				const attrs = {};
				for (const field of AWS_LAMBDA_CONTEXT_FIELDS) {
					const value = awsLambda[field];
					if (typeof value === "string" || typeof value === "number") attrs[`aws.lambda.${field}`] = value;
				}
				safeSetSpanJSONAttributes(span, attrs);
			}
			const awsCloudwatch = contexts["aws.cloudwatch.logs"];
			if (awsCloudwatch) {
				const attrs = {};
				for (const field of AWS_CLOUDWATCH_CONTEXT_FIELDS) {
					const value = awsCloudwatch[field];
					if (typeof value === "string" || typeof value === "number") attrs[`aws.cloudwatch.logs.${field}`] = value;
				}
				safeSetSpanJSONAttributes(span, attrs);
			}
		}
	};
});
/**
* Traces AWS Lambda invocations and captures their errors.
*/
const awsLambdaIntegration = defineIntegration(_awsLambdaIntegration);
export { awsLambdaIntegration, redirectLambdaHandler };

//# sourceMappingURL=awslambda.js.map