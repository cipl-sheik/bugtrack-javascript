import { setTunnelDefaults } from "@bugtrack/core/server";
import { handleRequest } from "../../server/middleware.js";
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
	return handleRequest()(ctx, next);
};
export { onRequest, setTunnelDefaults };

//# sourceMappingURL=index.js.map