import { setAsyncLocalStorageAsyncContextStrategy } from "@bugtrack/server-utils/no-diagnostic-channels";
import { wrapRequestHandlerWithInit } from "./wrapRequestHandlerWithInit.js";
import { init } from "./sdk.js";
// src/pages-plugin.ts
function bugtrackPagesPlugin(handlerOrOptions) {
	setAsyncLocalStorageAsyncContextStrategy();
	return (context) => {
		if (context.request.method === "OPTIONS" || context.request.method === "HEAD") return context.next();
		const options = typeof handlerOrOptions === "function" ? handlerOrOptions(context) : handlerOrOptions;
		const executionContext = {
			...context,
			props: {}
		};
		return wrapRequestHandlerWithInit({
			options,
			request: context.request,
			context: executionContext
		}, () => context.next(), init);
	};
}
export { bugtrackPagesPlugin };

//# sourceMappingURL=pages-plugin.js.map