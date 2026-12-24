import { GLOBAL_OBJ } from "@bugtrack/core";
// src/common/utils/basePath.ts
const globalWithInjectedValues = GLOBAL_OBJ;
/**
* The app's `basePath`, which `withBugTrackConfig` injects. The client bundle reads it from `env`. On the server,
* `@bugtrack/nextjs` is external, so `env` isn't inlined there and it reads the injected global instead.
*/
function getInjectedBasePath() {
	return process.env._bugtrackBasePath || globalWithInjectedValues._bugtrackBasePath;
}
export { getInjectedBasePath };

//# sourceMappingURL=basePath.js.map