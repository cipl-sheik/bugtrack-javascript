let _bugtrack_core = require("@bugtrack/core");
const require_serverBuild = require("../serverBuild.js");
// src/server/integration/reactRouterServer.ts
const INTEGRATION_NAME = "ReactRouterServer";
/**
* Integration capturing tracing data for React Router server functions.
*/
const reactRouterServerIntegration = (0, _bugtrack_core.defineIntegration)(() => {
	return {
		name: INTEGRATION_NAME,
		setupOnce() {
			require_serverBuild.registerServerBuildGlobal();
		}
	};
});
exports.reactRouterServerIntegration = reactRouterServerIntegration;

//# sourceMappingURL=reactRouterServer.js.map