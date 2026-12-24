let _nuxt_kit = require("@nuxt/kit");
let _bugtrack_core = require("@bugtrack/core");
const require_buildAssets = require("../common/buildAssets.js");
const require_databaseConfig = require("./databaseConfig.js");
const require_utils = require("./utils.js");
// src/vite/cloudflare.ts
const WRAPPED_ENTRY_ID = "\0bugtrack-cloudflare-entry";
const ORIGINAL_ENTRY_QUERY = "?bugtrack-cloudflare-original";
const NITRO_DURABLE_OBJECT = "$DurableObject";
function normalizePath(path) {
	return path.replace(/\\/g, "/");
}
/**
* On a Cloudflare preset, wraps the Nitro Worker entry with `withBugTrack` of `@bugtrack/cloudflare`, which gets its
* options from the default export of `optionsFile`, and names the transaction of each request. It also wraps the
* Durable Object that Nitro exports with `instrumentDurableObjectWithBugTrack`, and turns off a
* `bugtrackCloudflareNitroPlugin` of the app. It does nothing in dev and on the `cloudflare-worker` preset.
*/
function setupCloudflareEntry(nuxt, optionsFile) {
	nuxt.hook("nitro:init", (nitro) => {
		var _nitro$options;
		if (nuxt.options._prepare || nitro.options.dev || !require_utils.isCloudflarePreset(nitro.options.preset)) return;
		if (nitro.options.preset.replace(/-/g, "_") === "cloudflare_worker") {
			(0, _bugtrack_core.consoleSandbox)(() => {
				console.warn("[BugTrack] The Worker of the `cloudflare-worker` preset has no default export, so BugTrack cannot wrap it with `withBugTrack`. Use the `cloudflare-module` preset to set up the SDK from `bugtrack.cloudflare.config.ts`.");
			});
			return;
		}
		(_nitro$options = nitro.options).rollupConfig ?? (_nitro$options.rollupConfig = { output: {} });
		if (nitro.options.rollupConfig.plugins === null || nitro.options.rollupConfig.plugins === void 0) nitro.options.rollupConfig.plugins = [];
		else if (!Array.isArray(nitro.options.rollupConfig.plugins)) nitro.options.rollupConfig.plugins = [nitro.options.rollupConfig.plugins];
		const { baseURL, buildAssetsDir } = nuxt.options.app;
		nitro.options.rollupConfig.plugins.push(wrapCloudflareEntryWithBugTrack(nitro.options.entry, optionsFile, require_buildAssets.getNuxtBuildAssetsPath(baseURL, buildAssetsDir)));
		const entryPlugin = (0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href).resolve("./runtime/plugins/cloudflare-entry.server");
		nitro.options.plugins.unshift(entryPlugin);
		nitro.hooks.hook("prerender:config", (prerenderConfig) => {
			prerenderConfig.plugins = [entryPlugin, ...prerenderConfig.plugins ?? []];
		});
		require_databaseConfig.skipDatabaseInstrumentation(nitro, "cloudflare-d1");
	});
}
/**
* A Rollup plugin that replaces the Nitro Worker entry with a module that exports its default export and its
* `$DurableObject` export wrapped by `runtime/utils/wrapCloudflareEntry`, with the options that `optionsFile`
* returns, and all its other exports unchanged. `buildAssetsPath` is the path of the build output that the SDK ignores.
*
* Only exported for testing.
*/
function wrapCloudflareEntryWithBugTrack(entry, optionsFile, buildAssetsPath) {
	let hasDurableObject = false;
	let hasDefaultExport = true;
	const wrapperModule = (0, _nuxt_kit.createResolver)(require("url").pathToFileURL(__filename).href).resolve("./runtime/utils/wrapCloudflareEntry");
	function getWrappedEntryCode(originalEntry) {
		const lines = [
			`import { wrapNitroCloudflareEntryWithBugTrack } from ${(0, _bugtrack_core.stringifyForCodeInjection)(wrapperModule)};`,
			`import userOptions from ${(0, _bugtrack_core.stringifyForCodeInjection)(optionsFile)};`,
			`import handler from ${(0, _bugtrack_core.stringifyForCodeInjection)(originalEntry)};`,
			`export * from ${(0, _bugtrack_core.stringifyForCodeInjection)(originalEntry)};`,
			`export default wrapNitroCloudflareEntryWithBugTrack(userOptions, handler, ${buildAssetsPath ? (0, _bugtrack_core.stringifyForCodeInjection)(buildAssetsPath) : "undefined"});`
		];
		if (hasDurableObject) lines.push(`import { wrapNitroDurableObjectWithBugTrack } from ${(0, _bugtrack_core.stringifyForCodeInjection)(wrapperModule)};`, `import { ${NITRO_DURABLE_OBJECT} as NitroDurableObject } from ${(0, _bugtrack_core.stringifyForCodeInjection)(originalEntry)};`, `export const ${NITRO_DURABLE_OBJECT} = wrapNitroDurableObjectWithBugTrack(userOptions, NitroDurableObject);`);
		return lines.join("\n");
	}
	return {
		name: "bugtrack-nuxt-cloudflare-entry",
		async resolveId(source, importer, options) {
			if (!options.isEntry || normalizePath(source) !== normalizePath(entry)) return null;
			const resolution = await this.resolve(source, importer, {
				...options,
				skipSelf: true
			});
			if (!resolution || resolution.external) return null;
			const moduleInfo = await this.load(resolution);
			if (!moduleInfo.exports?.includes("default")) {
				hasDefaultExport = false;
				this.warn(`[BugTrack] The Nitro entry has no default export, so BugTrack cannot wrap it with \`withBugTrack\`.`);
				return null;
			}
			hasDurableObject = moduleInfo.exports.includes(NITRO_DURABLE_OBJECT);
			return WRAPPED_ENTRY_ID;
		},
		load(id) {
			return id === WRAPPED_ENTRY_ID ? getWrappedEntryCode(entry) : null;
		},
		transform(code, id) {
			if (!hasDefaultExport || !this.getModuleInfo(id)?.isEntry || normalizePath(id).replace(JS_EXTENSION_REGEX, "") !== normalizePath(entry).replace(JS_EXTENSION_REGEX, "")) return null;
			const exportedNames = getExportedNames(this.parse(code).body);
			if (!exportedNames.has("default")) {
				this.warn(`[BugTrack] The Nitro entry has no default export, so BugTrack cannot wrap it with \`withBugTrack\`.`);
				return null;
			}
			hasDurableObject = exportedNames.has(NITRO_DURABLE_OBJECT);
			return {
				code: getWrappedEntryCode(`${id}${ORIGINAL_ENTRY_QUERY}`),
				map: { mappings: "" }
			};
		}
	};
}
const JS_EXTENSION_REGEX = /\.[cm]?[jt]s$/;
function getExportedNames(programBody) {
	const names = /* @__PURE__ */ new Set();
	for (const node of programBody) if (node.type === "ExportDefaultDeclaration") names.add("default");
	else if (node.type === "ExportNamedDeclaration") {
		names.add(node.declaration?.id?.name);
		node.declaration?.declarations?.forEach((declaration) => names.add(declaration.id?.name));
		node.specifiers?.forEach((specifier) => names.add(specifier.exported?.name ?? specifier.exported?.value));
	}
	return names;
}
exports.setupCloudflareEntry = setupCloudflareEntry;
exports.wrapCloudflareEntryWithBugTrack = wrapCloudflareEntryWithBugTrack;

//# sourceMappingURL=cloudflare.js.map