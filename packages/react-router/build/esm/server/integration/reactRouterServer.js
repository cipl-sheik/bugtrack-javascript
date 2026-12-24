import { defineIntegration } from "@bugtrack/core";
import { registerServerBuildGlobal } from "../serverBuild.js";
// src/server/integration/reactRouterServer.ts
const INTEGRATION_NAME = "ReactRouterServer";
/**
* Integration capturing tracing data for React Router server functions.
*/
const reactRouterServerIntegration = defineIntegration(() => {
	return {
		name: INTEGRATION_NAME,
		setupOnce() {
			registerServerBuildGlobal();
		}
	};
});
export { reactRouterServerIntegration };

//# sourceMappingURL=reactRouterServer.js.map