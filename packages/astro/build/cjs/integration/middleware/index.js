Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_middleware = require("../../server/middleware.js");
let _bugtrack_core_server = require("@bugtrack/core/server");
// src/integration/middleware/index.ts
/**
* This export is used by our integration to automatically add the middleware.
*
* It's not possible to pass options at this moment, so we'll call our middleware
* factory function with the default options. Users can deactivate the automatic
* middleware registration in our integration and manually add it in their own
* `/src/middleware.js` file.
*/
const onRequest = (ctx, next) => {
	return require_middleware.handleRequest()(ctx, next);
};
exports.onRequest = onRequest;
exports.setTunnelDefaults = _bugtrack_core_server.setTunnelDefaults;

//# sourceMappingURL=index.js.map