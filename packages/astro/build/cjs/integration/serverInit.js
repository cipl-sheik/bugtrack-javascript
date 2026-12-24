// src/integration/serverInit.ts
const SERVER_INIT_MODULE = "virtual:@bugtrack/astro/server-init";
/**
* The middleware entrypoint the integration registers instead of `@bugtrack/astro/middleware` when it injects the init.
*/
const BUGTRACK_MIDDLEWARE_MODULE = "virtual:@bugtrack/astro/middleware";
/**
* The `page-ssr` script that runs the server init.
*/
const SERVER_INIT_IMPORT = `import "${SERVER_INIT_MODULE}";\n`;
/**
* Serves the server init as one module that SSR pages and the BugTrack middleware both import, so it runs once, on
* whichever request comes first. With `injectIntoEntry`, a build also imports it from the server entry, so the SDK is
* set up before the server takes its first request: a tunnel request from a prerendered page on a cold server renders
* no SSR page and would otherwise reach the app before the runtime answers tunnel requests.
*/
function makeServerInitVitePlugin(serverInitSnippet, { injectIntoEntry = false } = {}) {
	let isBuild = false;
	return {
		name: "bugtrack-astro-server-init",
		configResolved: (config) => {
			isBuild = config.command === "build";
		},
		resolveId: (id) => id === SERVER_INIT_MODULE || id === "virtual:@bugtrack/astro/middleware" ? `\0${id}` : null,
		load: (id) => {
			if (id === `\0${SERVER_INIT_MODULE}`) return serverInitSnippet;
			return id === `\0virtual:@bugtrack/astro/middleware` ? `${SERVER_INIT_IMPORT}export { onRequest } from "@bugtrack/astro/middleware";\n` : null;
		},
		transform(code, id, options) {
			if (!injectIntoEntry || !isBuild || !options?.ssr || !this.getModuleInfo(id)?.isEntry) return null;
			return {
				code: `${SERVER_INIT_IMPORT}${code}`,
				map: null
			};
		}
	};
}
exports.BUGTRACK_MIDDLEWARE_MODULE = BUGTRACK_MIDDLEWARE_MODULE;
exports.SERVER_INIT_IMPORT = SERVER_INIT_IMPORT;
exports.makeServerInitVitePlugin = makeServerInitVitePlugin;

//# sourceMappingURL=serverInit.js.map