import { FUNCTION, WEBSOCKET } from "@bugtrack/conventions/op";
import { captureException, debug } from "@bugtrack/core";
import { DEBUG_BUILD } from "../debug-build.js";
import { ensureInstrumented } from "../instrument.js";
import { init } from "../sdk.js";
import { wrapMethodWithBugTrack } from "../wrapMethodWithBugTrack.js";
import { wrapRequestHandlerWithInit } from "../wrapRequestHandlerWithInit.js";
// src/instrumentations/instrumentDurableObjectHandlers.ts
/**
* Instruments the built-in Durable Object handler methods on a constructed instance.
*
* These are the methods that are available on a Durable Object
* ref: https://developers.cloudflare.com/durable-objects/api/base/
* - obj.alarm
* - obj.fetch
* - obj.webSocketError
* - obj.webSocketClose
* - obj.webSocketMessage
*
* Any other public methods on the Durable Object instance are RPC calls.
*
* @internal
*/
function instrumentDurableObjectHandlers(obj, options, context) {
	if (obj.fetch && typeof obj.fetch === "function") setInstanceHandler(obj, "fetch", ensureInstrumented(obj.fetch.bind(obj), (original) => new Proxy(original, { apply(target, thisArg, args) {
		return wrapRequestHandlerWithInit({
			options,
			request: args[0],
			context
		}, () => {
			return Reflect.apply(target, thisArg, args);
		}, init);
	} })));
	if (obj.alarm && typeof obj.alarm === "function") setInstanceHandler(obj, "alarm", wrapMethodWithBugTrack({
		options,
		context,
		spanName: "alarm",
		spanOp: FUNCTION,
		startNewTrace: true,
		origin: "auto.faas.cloudflare.durable_object"
	}, obj.alarm.bind(obj)));
	if (obj.webSocketMessage && typeof obj.webSocketMessage === "function") setInstanceHandler(obj, "webSocketMessage", wrapMethodWithBugTrack({
		options,
		context,
		spanName: "webSocketMessage",
		spanOp: WEBSOCKET,
		origin: "auto.faas.cloudflare.durable_object"
	}, obj.webSocketMessage.bind(obj)));
	if (obj.webSocketClose && typeof obj.webSocketClose === "function") setInstanceHandler(obj, "webSocketClose", wrapMethodWithBugTrack({
		options,
		context,
		spanName: "webSocketClose",
		spanOp: WEBSOCKET,
		origin: "auto.faas.cloudflare.durable_object"
	}, obj.webSocketClose.bind(obj)));
	if (obj.webSocketError && typeof obj.webSocketError === "function") setInstanceHandler(obj, "webSocketError", wrapMethodWithBugTrack({
		options,
		context,
		spanName: "webSocketError",
		spanOp: WEBSOCKET,
		origin: "auto.faas.cloudflare.durable_object"
	}, obj.webSocketError.bind(obj), (_, error) => captureException(error, { mechanism: {
		type: "auto.faas.cloudflare.durable_object_websocket",
		handled: false
	} })));
}
/**
* Installs an instrumented handler as an own property of the Durable Object instance.
*
* A plain assignment is not always possible. The `agents` package installs its handlers with
* `Object.defineProperty(instance, name, { value, configurable: true })`, and `defineProperty`
* leaves `writable` at `false`. Assigning to such a property throws a `TypeError` in strict mode,
* so a read-only property is redefined instead. When the property can be neither assigned nor
* redefined, the handler stays uninstrumented rather than breaking the object.
*/
function setInstanceHandler(obj, name, handler) {
	const descriptor = Object.getOwnPropertyDescriptor(obj, name);
	try {
		if (descriptor?.writable === false) Object.defineProperty(obj, name, {
			value: handler,
			writable: true,
			enumerable: descriptor.enumerable,
			configurable: descriptor.configurable
		});
		else obj[name] = handler;
	} catch (error) {
		DEBUG_BUILD && debug.warn(`Failed to instrument Durable Object handler "${name}"`, error);
	}
}
export { instrumentDurableObjectHandlers };

//# sourceMappingURL=instrumentDurableObjectHandlers.js.map