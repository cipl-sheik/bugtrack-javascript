const require_runtime = require("../_virtual/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let fs = require("fs");
let path = require("path");
const require_wrapServerEntryWithDynamicImport = require("./wrapServerEntryWithDynamicImport.js");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/config/addInstrumentation.ts
const staticHostPresets = ["github_pages"];
const serverFilePresets = ["netlify"];
/**
* Copies the server preload into the Nitro output.
*/
async function addInstrumentationFileToBuild(nitro) {
	nitro.hooks.hook("close", async () => {
		if (staticHostPresets.includes(nitro.options.preset)) return;
		const buildDir = nitro.options.buildDir;
		const serverDir = nitro.options.output.serverDir;
		try {
			const instrumentSource = path.resolve(buildDir, "build", "ssr", "instrument.server.js");
			const instrumentDestination = path.resolve(serverDir, "instrument.server.mjs");
			await fs.promises.copyFile(instrumentSource, instrumentDestination);
			(0, _bugtrack_core.consoleSandbox)(() => {
				console.log(`[BugTrack SolidStart withBugTrack] Successfully created ${instrumentDestination}.`);
			});
		} catch (error) {
			(0, _bugtrack_core.consoleSandbox)(() => {
				console.warn("[BugTrack SolidStart withBugTrack] Failed to add instrumentation file to build.", error);
			});
		}
	});
}
/**
* Adds an `instrument.server.mjs` import to the top of the server entry file.
*
* This is meant as an escape hatch and should only be used in environments where
* it's not possible to `--import` the file instead as it comes with a limited
* tracing experience, only collecting http traces.
*/
async function addBugTrackTopImport(nitro) {
	nitro.hooks.hook("close", async () => {
		const buildPreset = nitro.options.preset;
		const serverDir = nitro.options.output.serverDir;
		if (staticHostPresets.includes(buildPreset)) return;
		const instrumentationFile = path.resolve(serverDir, "instrument.server.mjs");
		const serverEntryFileName = serverFilePresets.includes(buildPreset) ? "server.mjs" : "index.mjs";
		const serverEntryFile = path.resolve(serverDir, serverEntryFileName);
		try {
			await fs.promises.access(instrumentationFile, fs.constants.F_OK);
		} catch (error) {
			(0, _bugtrack_core.consoleSandbox)(() => {
				console.warn(`[BugTrack SolidStart withBugTrack] Failed to add \`${instrumentationFile}\` as top level import to \`${serverEntryFile}\`.`, error);
			});
			return;
		}
		try {
			const updatedContent = `import './instrument.server.mjs';\n${await fs.promises.readFile(serverEntryFile, "utf-8")}`;
			await fs.promises.writeFile(serverEntryFile, updatedContent);
			(0, _bugtrack_core.consoleSandbox)(() => {
				console.log(`[BugTrack SolidStart withBugTrack] Added \`${instrumentationFile}\` as top level import to \`${serverEntryFile}\`.`);
			});
		} catch (error) {
			console.warn(`[BugTrack SolidStart withBugTrack] An error occurred when trying to add \`${instrumentationFile}\` as top level import to \`${serverEntryFile}\`.`, error);
		}
	});
}
/**
* This function modifies the Rollup configuration to include a plugin that wraps the entry file with a dynamic import (`import()`)
* and adds the BugTrack server config with the static `import` declaration.
*
* With this, the BugTrack server config can be loaded before all other modules of the application.
* See: https://nodejs.org/api/module.html#enabling
*/
async function addDynamicImportEntryFileWrapper({ nitro, rollupConfig, bugtrackPluginOptions }) {
	if (staticHostPresets.includes(nitro.options.preset)) return;
	const srcDir = nitro.options.srcDir;
	const serverInstrumentationPath = path.resolve(srcDir, "src", "instrument.server.ts");
	const instrumentationFileName = bugtrackPluginOptions.instrumentation ? path.basename(bugtrackPluginOptions.instrumentation) : "";
	rollupConfig.plugins.push(require_wrapServerEntryWithDynamicImport.wrapServerEntryWithDynamicImport({
		serverConfigFileName: bugtrackPluginOptions.instrumentation ? path.join(path.dirname(instrumentationFileName), path.parse(instrumentationFileName).name) : "instrument.server",
		serverEntrypointFileName: bugtrackPluginOptions.serverEntrypointFileName || nitro.options.preset,
		resolvedServerConfigPath: serverInstrumentationPath,
		entrypointWrappedFunctions: bugtrackPluginOptions.experimental_entrypointWrappedFunctions,
		debug: bugtrackPluginOptions.debug
	}));
}
exports.addBugTrackTopImport = addBugTrackTopImport;
exports.addDynamicImportEntryFileWrapper = addDynamicImportEntryFileWrapper;
exports.addInstrumentationFileToBuild = addInstrumentationFileToBuild;
exports.serverFilePresets = serverFilePresets;
exports.staticHostPresets = staticHostPresets;

//# sourceMappingURL=addInstrumentation.js.map