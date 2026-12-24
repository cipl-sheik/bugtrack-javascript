let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_debug_build = require("./debug-build.js");
// src/integrations/nitro/utils.ts
const INTEGRATION_NAME = "Nitro";
function isH3HTTPError(error) {
	return error instanceof Error && error.name === "HTTPError" && error.status > 99;
}
/**
* Skips `HTTPError`s with a 3xx or 4xx status that the app throws.
*
* h3 wraps a thrown error that is not an `HTTPError`, copies its status and sets `unhandled: true`.
* So a 401 from an upstream API is still sent.
*/
function defaultShouldHandleError(error) {
	return !(isH3HTTPError(error) && !error.unhandled && error.status >= 300 && error.status < 500);
}
/**
* Extracts the parameterized route pattern from the h3 event context.
*/
function getParameterizedRoute(event) {
	const matchedRoute = event.context?.matchedRoute;
	if (!matchedRoute) return;
	const routePath = matchedRoute.route;
	if (!routePath || routePath === "/**") return;
	return routePath;
}
// src/integrations/nitro/captureErrors.ts
function extractErrorContext(errorContext) {
	const ctx = {};
	if (!errorContext) return ctx;
	if (errorContext.event) {
		ctx.method = errorContext.event.req.method;
		ctx.path = (0, _bugtrack_core.parseStringToURLObject)(errorContext.event.req.url)?.pathname;
	}
	if (Array.isArray(errorContext.tags)) ctx.tags = errorContext.tags;
	return ctx;
}
/**
* Captures an error passed to Nitro's `error` hook and sends it to BugTrack, unless the `shouldHandleError` option of
* `nitroIntegration` skips it.
*/
async function captureNitroRequestError(error, errorContext) {
	const shouldHandleError = (0, _bugtrack_core.getClient)()?.getIntegrationByName("Nitro")?.getShouldHandleError?.() ?? defaultShouldHandleError;
	if (shouldHandleError === false || !shouldHandleError(error, errorContext ?? {})) return;
	if (isH3HTTPError(error) && (0, _bugtrack_core.isAlreadyCaptured)(error.cause)) return;
	const event = errorContext?.event;
	const route = event && getParameterizedRoute(event);
	(0, _bugtrack_core.withScope)((scope) => {
		if (route) scope.setTransactionName(`${event.req.method} ${route}`);
		(0, _bugtrack_core.captureException)(error, {
			captureContext: { contexts: { nitro: extractErrorContext(errorContext) } },
			mechanism: {
				handled: false,
				type: "auto.function.nitro.captureErrorHook"
			}
		});
	});
	await (0, _bugtrack_core_server.flushIfServerless)();
}
/**
* Captures an error thrown by a Nitro task and sends it to BugTrack, unless the `shouldHandleTaskError` option of
* `nitroIntegration` skips it.
*/
async function captureNitroTaskError(error, task) {
	const shouldHandleTaskError = (0, _bugtrack_core.getClient)()?.getIntegrationByName(INTEGRATION_NAME)?.getShouldHandleTaskError?.();
	if (shouldHandleTaskError === false || shouldHandleTaskError && !callShouldHandleTaskError(shouldHandleTaskError, error, task)) return;
	(0, _bugtrack_core.captureException)(error, {
		captureContext: { contexts: { nitro: { task: task.name } } },
		mechanism: {
			handled: false,
			type: "auto.function.nitro.task"
		}
	});
	await (0, _bugtrack_core_server.flushIfServerless)();
}
function callShouldHandleTaskError(shouldHandleTaskError, error, task) {
	try {
		return shouldHandleTaskError(error, task);
	} catch (callbackError) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("`shouldHandleTaskError` threw, so the task error is captured anyway:", callbackError);
		return true;
	}
}
// src/integrations/nitro/instrumentTasks.ts
/**
* Wraps the `run` function of every registered Nitro task to capture errors it throws.
*
* Nitro's scheduler catches task errors and only logs them, so they never reach the `error` hook.
* A run outside a span, such as a scheduled run, gets its own isolation scope and trace, so its errors and scope data
* are not shared with other runs or with anything else outside a request.
*/
function instrumentNitroTasks(tasks) {
	for (const task of Object.values(tasks)) {
		const originalResolve = task.resolve;
		if (!originalResolve) continue;
		task.resolve = async () => {
			const handler = await originalResolve();
			if (typeof handler?.run !== "function") return handler;
			return {
				...handler,
				run: (event) => {
					const runAndCapture = async () => {
						try {
							return await handler.run(event);
						} catch (error) {
							await captureNitroTaskError(error, event);
							throw error;
						}
					};
					return (0, _bugtrack_core.getActiveSpan)() ? runAndCapture() : (0, _bugtrack_core.withIsolationScope)(() => (0, _bugtrack_core.startNewTrace)(runAndCapture));
				}
			};
		};
	}
}
Object.defineProperty(exports, "INTEGRATION_NAME", {
	enumerable: true,
	get: function() {
		return INTEGRATION_NAME;
	}
});
Object.defineProperty(exports, "captureNitroRequestError", {
	enumerable: true,
	get: function() {
		return captureNitroRequestError;
	}
});
Object.defineProperty(exports, "getParameterizedRoute", {
	enumerable: true,
	get: function() {
		return getParameterizedRoute;
	}
});
Object.defineProperty(exports, "instrumentNitroTasks", {
	enumerable: true,
	get: function() {
		return instrumentNitroTasks;
	}
});

//# sourceMappingURL=instrumentTasks.js.map