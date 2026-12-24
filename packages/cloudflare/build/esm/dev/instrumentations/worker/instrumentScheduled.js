import { BUGTRACK_DESCRIPTION, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME, FAAS_CRON, FAAS_TIME, FAAS_TRIGGER } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
import { captureException, debug, hasSpanStreamingEnabled, startSpan, withIsolationScope } from "@bugtrack/core";
import { DEBUG_BUILD } from "../../debug-build.js";
import { flushAndDispose } from "../../flush.js";
import { ensureInstrumented } from "../../instrument.js";
import { getFinalOptions } from "../../options.js";
import { addCloudResourceContext } from "../../scope-utils.js";
import { init } from "../../sdk.js";
import { continueCloudflareTrace } from "../../utils/cloudflareTrace.js";
import { instrumentContext } from "../../utils/instrumentContext.js";
import { setInvocationState } from "../../utils/invocationContext.js";
import { instrumentEnv } from "./instrumentEnv.js";
// src/instrumentations/worker/instrumentScheduled.ts
function wrapScheduledHandler(controller, options, context, fn) {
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
		const description = `Scheduled Cron ${controller.cron}`;
		return startSpan({
			name: client && hasSpanStreamingEnabled(client) ? "scheduled" : description,
			attributes: {
				[BUGTRACK_OP]: FUNCTION,
				[BUGTRACK_DESCRIPTION]: description,
				[CODE_FUNCTION_NAME]: "scheduled",
				[FAAS_CRON]: controller.cron,
				[FAAS_TIME]: new Date(controller.scheduledTime).toISOString(),
				[FAAS_TRIGGER]: "timer",
				[BUGTRACK_ORIGIN]: "auto.faas.cloudflare.scheduled",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "task"
			}
		}, async () => {
			let finishCheckIn;
			try {
				finishCheckIn = client?.getIntegrationByName("CronTriggers")?.startCheckIn(controller.cron);
			} catch (e) {
				DEBUG_BUILD && debug.warn("Failed to send the in_progress cron check-in", e);
			}
			const finish = (status) => {
				try {
					finishCheckIn?.(status);
				} catch (e) {
					DEBUG_BUILD && debug.warn(`Failed to send the ${status} cron check-in`, e);
				}
			};
			try {
				const result = await fn();
				finish("ok");
				return result;
			} catch (e) {
				finish("error");
				captureException(e, { mechanism: {
					handled: false,
					type: "auto.faas.cloudflare.scheduled"
				} });
				throw e;
			} finally {
				waitUntil(flushAndDispose(client));
			}
		});
	});
}
/**
* Instruments a scheduled handler for ExportedHandler (env/ctx come from args).
*/
function instrumentExportedHandlerScheduled(handler, optionsCallback) {
	if (!("scheduled" in handler) || typeof handler.scheduled !== "function") return;
	handler.scheduled = ensureInstrumented(handler.scheduled, (original) => new Proxy(original, { apply(target, thisArg, args) {
		const [controller, env, ctx] = args;
		const context = instrumentContext(ctx);
		const options = getFinalOptions(optionsCallback(env), env);
		args[1] = instrumentEnv(env, options);
		args[2] = context;
		return wrapScheduledHandler(controller, options, context, () => target.apply(thisArg, args));
	} }));
}
/**
* Instruments a scheduled method for WorkerEntrypoint (options/context already available).
*/
function instrumentWorkerEntrypointScheduled(instance, options, context) {
	if (!instance.scheduled) return;
	const original = instance.scheduled.bind(instance);
	instance.scheduled = new Proxy(original, { apply(target, thisArg, args) {
		const [controller] = args;
		return wrapScheduledHandler(controller, options, context, () => Reflect.apply(target, thisArg, args));
	} });
}
export { instrumentExportedHandlerScheduled, instrumentWorkerEntrypointScheduled };

//# sourceMappingURL=instrumentScheduled.js.map