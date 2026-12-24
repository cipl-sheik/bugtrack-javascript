import { debug, getClient, withIsolationScope } from "@bugtrack/core";
import { wrapServerRequestHandler } from "@bugtrack/server-utils/request-handler";
// src/wrap-deno-request-handler.ts
const wrapDenoRequestHandler = (wrapperOptions, handler) => {
	return withIsolationScope(async (isolationScope) => {
		const { request, info, getRequestOptions } = wrapperOptions;
		const client = getClient();
		if (!client) {
			debug.warn("Cannot instrument Deno.serve request. No client defined.");
			return handler();
		}
		isolationScope.setClient(client);
		return wrapServerRequestHandler({
			request,
			client,
			isolationScope,
			options: getRequestOptions(client),
			origin: "auto.http.deno",
			mechanism: {
				handled: false,
				type: "auto.http.deno",
				data: { function: "serve" }
			},
			getSocketAddress: () => {
				const remoteAddr = info?.remoteAddr;
				return remoteAddr?.hostname ? {
					address: remoteAddr.hostname,
					port: remoteAddr.port
				} : void 0;
			}
		}, handler);
	});
};
export { wrapDenoRequestHandler };

//# sourceMappingURL=wrap-deno-request-handler.js.map