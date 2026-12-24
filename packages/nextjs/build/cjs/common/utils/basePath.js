// src/common/utils/basePath.ts
const globalWithInjectedValues = require("@bugtrack/core").GLOBAL_OBJ;
/**
* The app's `basePath`, which `withBugTrackConfig` injects. The client bundle reads it from `env`. On the server,
* `@bugtrack/nextjs` is external, so `env` isn't inlined there and it reads the injected global instead.
*/
function getInjectedBasePath() {
	return process.env._bugtrackBasePath || globalWithInjectedValues._bugtrackBasePath;
}
exports.getInjectedBasePath = getInjectedBasePath;

//# sourceMappingURL=basePath.js.map