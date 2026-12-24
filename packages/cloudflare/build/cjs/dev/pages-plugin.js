let _bugtrack_server_utils_no_diagnostic_channels = require("@bugtrack/server-utils/no-diagnostic-channels");
const require_wrapRequestHandlerWithInit = require("./wrapRequestHandlerWithInit.js");
const require_sdk = require("./sdk.js");
// src/pages-plugin.ts
function bugtrackPagesPlugin(handlerOrOptions) {
	(0, _bugtrack_server_utils_no_diagnostic_channels.setAsyncLocalStorageAsyncContextStrategy)();
	return (context) => {
		if (context.request.method === "OPTIONS" || context.request.method === "HEAD") return context.next();
		const options = typeof handlerOrOptions === "function" ? handlerOrOptions(context) : handlerOrOptions;
		const executionContext = {
			...context,
			props: {}
		};
		return require_wrapRequestHandlerWithInit.wrapRequestHandlerWithInit({
			options,
			request: context.request,
			context: executionContext
		}, () => context.next(), require_sdk.init);
	};
}
exports.bugtrackPagesPlugin = bugtrackPagesPlugin;

//# sourceMappingURL=pages-plugin.js.map