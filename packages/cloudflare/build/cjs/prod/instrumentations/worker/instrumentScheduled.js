let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../../debug-build.js");
const require_flush = require("../../flush.js");
const require_instrument = require("../../instrument.js");
const require_options = require("../../options.js");
const require_scope_utils = require("../../scope-utils.js");
const require_sdk = require("../../sdk.js");
const require_cloudflareTrace = require("../../utils/cloudflareTrace.js");
const require_instrumentContext = require("../../utils/instrumentContext.js");
const require_invocationContext = require("../../utils/invocationContext.js");
const require_instrumentEnv = require("./instrumentEnv.js");
// src/instrumentations/worker/instrumentScheduled.ts
function wrapScheduledHandler(controller, options, context, fn) {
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
		const description = `Scheduled Cron ${controller.cron}`;
		return (0, _bugtrack_core.startSpan)({
			name: client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? "scheduled" : description,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
				[_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description,
				[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "scheduled",
				[_bugtrack_conventions_attributes.FAAS_CRON]: controller.cron,
				[_bugtrack_conventions_attributes.FAAS_TIME]: new Date(controller.scheduledTime).toISOString(),
				[_bugtrack_conventions_attributes.FAAS_TRIGGER]: "timer",
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.faas.cloudflare.scheduled",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "task"
			}
		}, async () => {
			let finishCheckIn;
			try {
				finishCheckIn = client?.getIntegrationByName("CronTriggers")?.startCheckIn(controller.cron);
			} catch (e) {
				require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Failed to send the in_progress cron check-in", e);
			}
			const finish = (status) => {
				try {
					finishCheckIn?.(status);
				} catch (e) {
					require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn(`Failed to send the ${status} cron check-in`, e);
				}
			};
			try {
				const result = await fn();
				finish("ok");
				return result;
			} catch (e) {
				finish("error");
				(0, _bugtrack_core.captureException)(e, { mechanism: {
					handled: false,
					type: "auto.faas.cloudflare.scheduled"
				} });
				throw e;
			} finally {
				waitUntil(require_flush.flushAndDispose(client));
			}
		});
	});
}
/**
* Instruments a scheduled handler for ExportedHandler (env/ctx come from args).
*/
function instrumentExportedHandlerScheduled(handler, optionsCallback) {
	if (!("scheduled" in handler) || typeof handler.scheduled !== "function") return;
	handler.scheduled = require_instrument.ensureInstrumented(handler.scheduled, (original) => new Proxy(original, { apply(target, thisArg, args) {
		const [controller, env, ctx] = args;
		const context = require_instrumentContext.instrumentContext(ctx);
		const options = require_options.getFinalOptions(optionsCallback(env), env);
		args[1] = require_instrumentEnv.instrumentEnv(env, options);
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
exports.instrumentExportedHandlerScheduled = instrumentExportedHandlerScheduled;
exports.instrumentWorkerEntrypointScheduled = instrumentWorkerEntrypointScheduled;

//# sourceMappingURL=instrumentScheduled.js.map