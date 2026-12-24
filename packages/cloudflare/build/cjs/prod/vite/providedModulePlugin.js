const require_runtime = require("../_virtual/_rolldown/runtime.js");
let node_path = require("node:path");
let magic_string = require("magic-string");
magic_string = require_runtime.__toESM(magic_string);
// src/vite/providedModulePlugin.ts
/**
* Build the matcher for one `@bugtrack/server-utils` integration module.
*
* Plain `endsWith`, not a `RegExp`: nothing here needs pattern matching, and building one from
* a caller-supplied string would need escaping, which is the only reason this file would have to
* import from `@bugtrack/core`. A build-time plugin should not drag the SDK into the build.
*/
function createIntegrationModuleMatcher(integrationModule) {
	const suffix = `@bugtrack/server-utils/build/esm/integrations/${integrationModule}.js`;
	return (id) => id.replace(/\\/g, "/").replace(/[?#].*$/, "").endsWith(suffix);
}
function buildProviderSnippet({ moduleName, identifier }) {
	const marker = "globalThis.__BUGTRACK_ORCHESTRION__";
	return `import * as ${identifier} from '${moduleName}';\n(${marker} = ${marker} || {});\n(${marker}.providedModules = ${marker}.providedModules || {});\nObject.defineProperty(${marker}.providedModules, '${moduleName}', { configurable: true, enumerable: true, get() { return ${identifier}; } });\n`;
}
/**
* Build a Vite plugin that hands a package to one of BugTrack's integration modules in a bundled
* worker, which has no `node_modules` to resolve it from. For Mastra, this prepends roughly the
* following to `@bugtrack/server-utils/build/esm/integrations/mastra.js`:
*
* ```js
* import * as __BUGTRACK_MASTRA_OBSERVABILITY__ from '@mastra/observability';
* globalThis.__BUGTRACK_ORCHESTRION__.providedModules['@mastra/observability'] = __BUGTRACK_MASTRA_OBSERVABILITY__; // as a getter
* ```
*
* Only for packages the app doesn't import itself: this import is what brings them into the bundle.
* A package the app loads anyway publishes itself instead (`selfProvidedModules`), which adds no
* edge to BugTrack's module and so can't close a cycle.
*/
function createProvidedModulePlugin(options) {
	const isIntegrationModuleId = createIntegrationModuleMatcher(options.integrationModule);
	let root = process.cwd();
	let providerSnippet;
	return {
		name: options.name,
		applyToEnvironment(environment) {
			return environment.config.consumer === "server";
		},
		configResolved(config) {
			root = config.root;
		},
		async buildStart() {
			if (providerSnippet) return;
			try {
				if (!await this.resolve(options.moduleName, (0, node_path.resolve)(root, "noop.js"))) return;
			} catch (error) {
				this.warn(`[BugTrack] could not resolve ${options.moduleName} while probing for it; injecting the provider anyway. ${error?.message ?? error}`);
			}
			providerSnippet = buildProviderSnippet(options);
		},
		transform(code, id) {
			if (!providerSnippet || !isIntegrationModuleId(id) || code.includes(options.identifier)) return void 0;
			const ms = new magic_string.default(code);
			ms.prepend(providerSnippet);
			return {
				code: ms.toString(),
				map: ms.generateMap({ hires: true })
			};
		}
	};
}
exports.createIntegrationModuleMatcher = createIntegrationModuleMatcher;
exports.createProvidedModulePlugin = createProvidedModulePlugin;

//# sourceMappingURL=providedModulePlugin.js.map