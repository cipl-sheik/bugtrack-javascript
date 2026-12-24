let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_flush = require("../../flush.js");
const require_instrument = require("../../instrument.js");
const require_options = require("../../options.js");
const require_scope_utils = require("../../scope-utils.js");
const require_sdk = require("../../sdk.js");
const require_cloudflareTrace = require("../../utils/cloudflareTrace.js");
const require_instrumentContext = require("../../utils/instrumentContext.js");
const require_invocationContext = require("../../utils/invocationContext.js");
const require_instrumentEnv = require("./instrumentEnv.js");
// src/instrumentations/worker/instrumentEmail.ts
/**
* Core email handler logic - wraps execution with BugTrack instrumentation.
*/
function wrapEmailHandler(emailMessage, options, context, fn) {
	return (0, _bugtrack_core.withIsolationScope)((isolationScope) => {
		const waitUntil = context.waitUntil.bind(context);
		require_invocationContext.setInvocationState(isolationScope, { ctx: context });
		const client = require_sdk.init({
			...options,
			ctx: context
		});
		isolationScope.setClient(client);
		require_scope_utils.addCloudResourceContext(isolationScope);
		require_cloudflareTrace.continueCloudflareTrace(context);
		return (0, _bugtrack_core.startSpan)({
			name: "email",
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
				[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "email",
				[_bugtrack_conventions_attributes.FAAS_TRIGGER]: "email",
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.faas.cloudflare.email",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "task"
			}
		}, async () => {
			try {
				return await fn();
			} catch (e) {
				(0, _bugtrack_core.captureException)(e, { mechanism: {
					handled: false,
					type: "auto.faas.cloudflare.email"
				} });
				throw e;
			} finally {
				waitUntil(require_flush.flushAndDispose(client));
			}
		});
	});
}
/**
* Instruments an email handler for ExportedHandler (env/ctx come from args).
*/
function instrumentExportedHandlerEmail(handler, optionsCallback) {
	if (!("email" in handler) || typeof handler.email !== "function") return;
	handler.email = require_instrument.ensureInstrumented(handler.email, (original) => new Proxy(original, { apply(target, thisArg, args) {
		const [emailMessage, env, ctx] = args;
		const context = require_instrumentContext.instrumentContext(ctx);
		const options = require_options.getFinalOptions(optionsCallback(env), env);
		args[1] = require_instrumentEnv.instrumentEnv(env, options);
		args[2] = context;
		return wrapEmailHandler(emailMessage, options, context, () => target.apply(thisArg, args));
	} }));
}
/**
* Wraps the email method of a WorkerEntrypoint (options/context already available).
*/
function wrapWorkerEntrypointEmail(email, options, context) {
	return new Proxy(email, { apply(target, thisArg, args) {
		const [emailMessage] = args;
		return wrapEmailHandler(emailMessage, options, context, () => Reflect.apply(target, thisArg, args));
	} });
}
exports.instrumentExportedHandlerEmail = instrumentExportedHandlerEmail;
exports.wrapWorkerEntrypointEmail = wrapWorkerEntrypointEmail;

//# sourceMappingURL=instrumentEmail.js.map