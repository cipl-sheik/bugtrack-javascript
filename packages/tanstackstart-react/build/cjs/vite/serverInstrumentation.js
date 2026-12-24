const require_runtime = require("../_virtual/_rolldown/runtime.js");
let node_fs = require("node:fs");
let node_path = require("node:path");
const require_nitroSourceMaps = require("./nitroSourceMaps.js");
const require_release = require("./release.js");
node_fs = require_runtime.__toESM(node_fs);
node_path = require_runtime.__toESM(node_path);
// src/vite/serverInstrumentation.ts
const FILE_NAMES = [
	"instrument.server.ts",
	"instrument.server.mts",
	"instrument.server.js",
	"instrument.server.mjs"
];
const DIRECTORIES = ["", "src"];
const NITRO_PLUGIN_ID = "#bugtrack/tanstackstart-server-instrumentation";
const NITRO_RELEASE_PLUGIN_ID = "#bugtrack/tanstackstart-release";
/** Finds `instrument.server.{ts,mts,js,mjs}` in the project root or in `src/`. */
function findServerInstrumentationFile(root) {
	for (const directory of DIRECTORIES) for (const fileName of FILE_NAMES) {
		const file = node_path.join(root, directory, fileName);
		if (node_fs.existsSync(file)) return file;
	}
}
/**
* Bundles the server instrumentation file into the Nitro build and loads it from a Nitro plugin, which runs when the
* server starts. Nitro only imports the server entry in the first request, which is too late to trace that request.
*/
function makeServerInstrumentationPlugin({ debug, release }) {
	return {
		name: "bugtrack-tanstackstart-server-instrumentation",
		apply: "build",
		nitro: {
			name: "bugtrack-tanstackstart-server-instrumentation",
			setup(nitro) {
				if (nitro.options.dev) return;
				if (nitro.options.node === false) {
					require_nitroSourceMaps.logDebug(debug, `Not loading \`instrument.server\` in the Nitro server build, as the \`${nitro.options.preset}\` preset does not run Node.js.`);
					return;
				}
				const file = findServerInstrumentationFile(nitro.options.rootDir);
				if (!file) {
					require_nitroSourceMaps.logDebug(debug, "Found no `instrument.server.{ts,mts,js,mjs}` in the project root or in `src/`, so the SDK does not initialize itself when the server starts.");
					return;
				}
				nitro.options.virtual[NITRO_PLUGIN_ID] = `import ${JSON.stringify(file)};\nexport default () => {};\n`;
				nitro.options.plugins.unshift(NITRO_PLUGIN_ID);
				if (release) {
					nitro.options.virtual[NITRO_RELEASE_PLUGIN_ID] = `${require_release.getServerReleaseCode(release)}export default () => {};\n`;
					nitro.options.plugins.unshift(NITRO_RELEASE_PLUGIN_ID);
				}
				require_nitroSourceMaps.logDebug(debug, `Bundled \`${node_path.relative(nitro.options.rootDir, file)}\` into the Nitro server build. The SDK initializes itself when the server starts, no \`node --import\` needed.`);
			}
		}
	};
}
exports.findServerInstrumentationFile = findServerInstrumentationFile;
exports.makeServerInstrumentationPlugin = makeServerInstrumentationPlugin;

//# sourceMappingURL=serverInstrumentation.js.map