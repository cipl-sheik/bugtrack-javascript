import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME, FAAS_TRIGGER } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
import { captureException, startSpan, withIsolationScope } from "@bugtrack/core";
import { flushAndDispose } from "../../flush.js";
import { ensureInstrumented } from "../../instrument.js";
import { getFinalOptions } from "../../options.js";
import { addCloudResourceContext } from "../../scope-utils.js";
import { init } from "../../sdk.js";
import { continueCloudflareTrace } from "../../utils/cloudflareTrace.js";
import { instrumentContext } from "../../utils/instrumentContext.js";
import { setInvocationState } from "../../utils/invocationContext.js";
import { instrumentEnv } from "./instrumentEnv.js";
// src/instrumentations/worker/instrumentEmail.ts
/**
* Core email handler logic - wraps execution with BugTrack instrumentation.
*/
function wrapEmailHandler(emailMessage, options, context, fn) {
	return withIsolationScope((isolationScope) => {
		const waitUntil = context.waitUntil.bind(context);
		setInvocationState(isolationScope, { ctx: context });
		const client = init({
			...options,
			ctx: context
		});
		isolationScope.setClient(client);
		addCloudResourceContext(isolationScope);
		continueCloudflareTrace(context);
		return startSpan({
			name: "email",
			attributes: {
				[BUGTRACK_OP]: FUNCTION,
				[CODE_FUNCTION_NAME]: "email",
				[FAAS_TRIGGER]: "email",
				[BUGTRACK_ORIGIN]: "auto.faas.cloudflare.email",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "task"
			}
		}, async () => {
			try {
				return await fn();
			} catch (e) {
				captureException(e, { mechanism: {
					handled: false,
					type: "auto.faas.cloudflare.email"
				} });
				throw e;
			} finally {
				waitUntil(flushAndDispose(client));
			}
		});
	});
}
/**
* Instruments an email handler for ExportedHandler (env/ctx come from args).
*/
function instrumentExportedHandlerEmail(handler, optionsCallback) {
	if (!("email" in handler) || typeof handler.email !== "function") return;
	handler.email = ensureInstrumented(handler.email, (original) => new Proxy(original, { apply(target, thisArg, args) {
		const [emailMessage, env, ctx] = args;
		const context = instrumentContext(ctx);
		const options = getFinalOptions(optionsCallback(env), env);
		args[1] = instrumentEnv(env, options);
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
export { instrumentExportedHandlerEmail, wrapWorkerEntrypointEmail };

//# sourceMappingURL=instrumentEmail.js.map