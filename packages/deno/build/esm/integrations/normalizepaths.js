import { createStackParser, defineIntegration, dirname } from "@bugtrack/core";
import { nodeStackLineParser } from "@bugtrack/core/server";
// src/integrations/normalizepaths.ts
const INTEGRATION_NAME = "NormalizePaths";
function appRootFromErrorStack(error) {
	const paths = createStackParser(nodeStackLineParser())(error.stack || "").filter((f) => f.in_app && f.filename).map((f) => f.filename.replace(/^[A-Z]:/, "").replace(/\\/g, "/").split("/").filter((seg) => seg !== ""));
	const firstPath = paths[0];
	if (!firstPath) return;
	if (paths.length == 1) return dirname(firstPath.join("/"));
	let i = 0;
	while (firstPath[i] && paths.every((w) => w[i] === firstPath[i])) i++;
	return firstPath.slice(0, i).join("/");
}
function getCwd() {
	if (!Deno.permissions.querySync) return;
	const permission = Deno.permissions.querySync({
		name: "read",
		path: "./"
	});
	try {
		if (permission.state == "granted") return Deno.cwd();
	} catch {}
}
const _normalizePathsIntegration = (() => {
	let appRoot;
	/** Get the app root, and cache it after it was first fetched. */
	function getAppRoot(error) {
		if (appRoot === void 0) appRoot = getCwd() || appRootFromErrorStack(error);
		return appRoot;
	}
	return {
		name: INTEGRATION_NAME,
		processEvent(event) {
			const appRoot = getAppRoot(/* @__PURE__ */ new Error());
			if (appRoot) {
				for (const exception of event.exception?.values || []) for (const frame of exception.stacktrace?.frames || []) if (frame.filename && frame.in_app) {
					const startIndex = frame.filename.indexOf(appRoot);
					if (startIndex > -1) {
						const endIndex = startIndex + appRoot.length;
						frame.filename = `app://${frame.filename.substring(endIndex)}`;
					}
				}
			}
			return event;
		}
	};
});
/**
* Makes stack frame paths relative to your app's root directory, so they match your uploaded source maps.
*
* ```js
* BugTrack.init({
*   integrations: [
*     BugTrack.normalizePathsIntegration(),
*   ],
* })
* ```
*/
const normalizePathsIntegration = defineIntegration(_normalizePathsIntegration);
export { normalizePathsIntegration };

//# sourceMappingURL=normalizepaths.js.map