import { captureEvent, defineIntegration, eventFromUnknownInput, flush, getClient, isObjectLike, isPrimitive } from "@bugtrack/core";
import process from "node:process";
// src/integrations/globalhandlers.ts
const INTEGRATION_NAME = "GlobalHandlers";
let isExiting = false;
const uncaughtExceptions = /* @__PURE__ */ new WeakSet();
const _globalHandlersIntegration = ((options) => {
	const _options = {
		error: true,
		unhandledrejection: true,
		...options
	};
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			if (_options.error) installGlobalErrorHandler(client);
			if (_options.unhandledrejection) installGlobalUnhandledRejectionHandler(client);
		}
	};
});
/**
* Instruments global `error` and `unhandledrejection` listeners.
*
* ```js
* BugTrack.init({
*   integrations: [
*     BugTrack.globalHandlersIntegration(),
*   ],
* })
* ```
*/
const globalHandlersIntegration = defineIntegration(_globalHandlersIntegration);
function installGlobalErrorHandler(client) {
	globalThis.addEventListener("error", (data) => {
		if (getClient() !== client || isExiting) return;
		const { message, error } = data;
		captureUncaughtException(client, error || message, error);
		data.preventDefault();
		exitAfterFlush(error);
	});
}
function captureUncaughtException(client, exception, originalException) {
	const event = eventFromUnknownInput(client, getStackParser(), exception);
	event.level = "fatal";
	captureEvent(event, {
		originalException,
		mechanism: {
			handled: false,
			type: "auto.deno.global_handlers.error"
		}
	});
}
function exitAfterFlush(error) {
	isExiting = true;
	flush().then(() => {
		throw error;
	}, () => {
		throw error;
	});
}
function recordUncaughtException(error, origin) {
	if (origin === "uncaughtException" && isObjectLike(error)) uncaughtExceptions.add(error);
}
function installGlobalUnhandledRejectionHandler(client) {
	if (!process.listeners("uncaughtExceptionMonitor").includes(recordUncaughtException)) process.on("uncaughtExceptionMonitor", recordUncaughtException);
	globalThis.addEventListener("unhandledrejection", (e) => {
		if (getClient() !== client || isExiting) return;
		const stackParser = getStackParser();
		let error = e;
		try {
			if ("reason" in e) error = e.reason;
		} catch {}
		if (isObjectLike(error) && uncaughtExceptions.has(error)) captureUncaughtException(client, error, error);
		else {
			const event = isPrimitive(error) ? eventFromRejectionWithPrimitive(error) : eventFromUnknownInput(client, stackParser, error, void 0);
			event.level = "fatal";
			captureEvent(event, {
				originalException: error,
				mechanism: {
					handled: false,
					type: "auto.deno.global_handlers.unhandledrejection"
				}
			});
		}
		e.preventDefault();
		exitAfterFlush(error);
	});
}
/**
* Create an event from a promise rejection where the `reason` is a primitive.
*
* @param reason: The `reason` property of the promise rejection
* @returns An Event object with an appropriate `exception` value
*/
function eventFromRejectionWithPrimitive(reason) {
	return { exception: { values: [{
		type: "UnhandledRejection",
		value: `Non-Error promise rejection captured with value: ${String(reason)}`
	}] } };
}
function getStackParser() {
	const client = getClient();
	if (!client) return () => [];
	return client.getOptions().stackParser;
}
export { globalHandlersIntegration };

//# sourceMappingURL=globalhandlers.js.map