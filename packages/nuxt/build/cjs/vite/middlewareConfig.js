const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _nuxt_kit = require("@nuxt/kit");
let path = require("path");
const require_utils = require("./utils.js");
path = require_runtime.__toESM(path);
// src/vite/middlewareConfig.ts
/**
* Adds a server import for the middleware instrumentation.
*/
function addMiddlewareImports() {
	(0, _nuxt_kit.addServerImports)([{
		name: "wrapMiddlewareHandlerWithBugTrack",
		from: (0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href).resolve("./runtime/hooks/wrapMiddlewareHandler")
	}]);
}
/**
* Adds middleware instrumentation to the Nitro build.
*
* @param nitro Nitro instance
* @param isNitroV3 Whether the app builds with Nitro v3 (Nuxt 5)
*/
function addMiddlewareInstrumentation(nitro, isNitroV3) {
	require_utils.addNitroBuildPlugin(nitro, () => middlewareInstrumentationPlugin(nitro, isNitroV3));
}
/**
* Creates a rollup plugin for the middleware instrumentation by transforming the middleware code.
*
* @param nitro Nitro instance
* @param isNitroV3 Whether the app builds with Nitro v3 (Nuxt 5)
* @returns The rollup plugin for the middleware instrumentation.
*/
function middlewareInstrumentationPlugin(nitro, isNitroV3) {
	const middlewareFiles = /* @__PURE__ */ new Set();
	const wrapperModule = isNitroV3 ? "#imports/server" : "#imports";
	return {
		name: "bugtrack-nuxt-middleware-instrumentation",
		buildStart() {
			nitro.scannedHandlers?.forEach(({ middleware, handler }) => {
				if (middleware && handler) middlewareFiles.add(handler);
			});
		},
		transform(code, id) {
			if (middlewareFiles.has(id)) return {
				code: wrapMiddlewareCode(code, path.basename(id), wrapperModule),
				map: null
			};
			return null;
		}
	};
}
/**
* Wraps the middleware user code to instrument it.
*
* @param originalCode The original user code of the middleware.
* @param fileName The name of the middleware file, used for the span name and logging.
* @param wrapperModule Import specifier resolving to `wrapMiddlewareHandlerWithBugTrack`.
*
* @returns The wrapped user code of the middleware.
*/
function wrapMiddlewareCode(originalCode, fileName, wrapperModule) {
	const cleanFileName = fileName.replace(/\.(ts|js|mjs|mts|cts)$/, "");
	return `
import { wrapMiddlewareHandlerWithBugTrack } from '${wrapperModule}';

function defineInstrumentedEventHandler(handlerOrObject) {
  return defineEventHandler(wrapMiddlewareHandlerWithBugTrack(handlerOrObject, '${cleanFileName}'));
}

function instrumentedEventHandler(handlerOrObject) {
  return eventHandler(wrapMiddlewareHandlerWithBugTrack(handlerOrObject, '${cleanFileName}'));
}

function defineInstrumentedHandler(handlerOrObject) {
  return defineHandler(wrapMiddlewareHandlerWithBugTrack(handlerOrObject, '${cleanFileName}'));
}

${originalCode.replace(/defineEventHandler\(/g, "defineInstrumentedEventHandler(").replace(/eventHandler\(/g, "instrumentedEventHandler(").replace(/defineHandler\(/g, "defineInstrumentedHandler(")}
`;
}
exports.addMiddlewareImports = addMiddlewareImports;
exports.addMiddlewareInstrumentation = addMiddlewareInstrumentation;

//# sourceMappingURL=middlewareConfig.js.map