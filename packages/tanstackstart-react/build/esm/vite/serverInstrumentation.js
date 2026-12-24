import * as fs from "node:fs";
import * as path from "node:path";
import { logDebug } from "./nitroSourceMaps.js";
import { getServerReleaseCode } from "./release.js";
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
		const file = path.join(root, directory, fileName);
		if (fs.existsSync(file)) return file;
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
					logDebug(debug, `Not loading \`instrument.server\` in the Nitro server build, as the \`${nitro.options.preset}\` preset does not run Node.js.`);
					return;
				}
				const file = findServerInstrumentationFile(nitro.options.rootDir);
				if (!file) {
					logDebug(debug, "Found no `instrument.server.{ts,mts,js,mjs}` in the project root or in `src/`, so the SDK does not initialize itself when the server starts.");
					return;
				}
				nitro.options.virtual[NITRO_PLUGIN_ID] = `import ${JSON.stringify(file)};\nexport default () => {};\n`;
				nitro.options.plugins.unshift(NITRO_PLUGIN_ID);
				if (release) {
					nitro.options.virtual[NITRO_RELEASE_PLUGIN_ID] = `${getServerReleaseCode(release)}export default () => {};\n`;
					nitro.options.plugins.unshift(NITRO_RELEASE_PLUGIN_ID);
				}
				logDebug(debug, `Bundled \`${path.relative(nitro.options.rootDir, file)}\` into the Nitro server build. The SDK initializes itself when the server starts, no \`node --import\` needed.`);
			}
		}
	};
}
export { findServerInstrumentationFile, makeServerInstrumentationPlugin };

//# sourceMappingURL=serverInstrumentation.js.map