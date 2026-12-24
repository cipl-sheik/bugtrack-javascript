import { debug } from "@bugtrack/core";
import { handleServedTunnelRequest } from "@bugtrack/core/server";
// src/tunnelServer.ts
let hasPatchedDenoServe = false;
/**
* Answers tunnel requests ahead of every `Deno.serve` handler. `deno serve` starts the default export through the
* same global, so it's covered too. Nothing is answered unless the tunnel is on. A server started before `init`
* isn't covered.
*/
function patchDenoServe() {
	if (hasPatchedDenoServe) return;
	try {
		const originalServe = Deno.serve;
		const descriptor = Object.getOwnPropertyDescriptor(Deno, "serve");
		Object.defineProperty(Deno, "serve", {
			configurable: descriptor?.configurable ?? true,
			enumerable: descriptor?.enumerable ?? true,
			writable: true,
			value: function(...args) {
				return originalServe.apply(this, withTunnelHandler(args));
			}
		});
		hasPatchedDenoServe = true;
	} catch (error) {
		debug.warn("BugTrack tunnel: could not patch Deno.serve", error);
	}
}
/**
* Wraps the handler of `Deno.serve(handler)`, `Deno.serve(options, handler)` or `Deno.serve({ handler })`. Returns
* the arguments as they were if anything goes wrong, so the server still starts.
*/
function withTunnelHandler(args) {
	try {
		const handlerIndex = args.findIndex((arg) => typeof arg === "function");
		if (handlerIndex !== -1) {
			const wrapped = [...args];
			wrapped[handlerIndex] = wrapHandler(args[handlerIndex]);
			return wrapped;
		}
		const [options, ...rest] = args;
		if (options && typeof options.handler === "function") return [{
			...options,
			handler: wrapHandler(options.handler)
		}, ...rest];
	} catch (error) {
		debug.warn("BugTrack tunnel: could not wrap the Deno.serve handler", error);
	}
	return args;
}
function wrapHandler(handler) {
	return function(request, info) {
		return handleServedTunnelRequest(request) ?? handler.call(this, request, info);
	};
}
export { patchDenoServe };

//# sourceMappingURL=tunnelServer.js.map