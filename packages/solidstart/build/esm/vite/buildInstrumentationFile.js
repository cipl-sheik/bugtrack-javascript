import { consoleSandbox, stringifyForCodeInjection } from "@bugtrack/core";
import * as fs from "fs";
import * as path from "path";
import { TUNNEL_BASE_PATH_GLOBAL } from "../common/tunnel.js";
// src/vite/buildInstrumentationFile.ts
/**
* A BugTrack plugin for SolidStart to build the server
* `instrument.server.ts` file.
*/
function makeBuildInstrumentationFilePlugin(options = {}, basePath = "") {
	let instrumentationFile;
	return {
		name: "bugtrack-solidstart-build-instrumentation-file",
		apply: "build",
		enforce: "post",
		banner(chunk) {
			const isInstrumentationFile = !!chunk.facadeModuleId && path.resolve(chunk.facadeModuleId) === instrumentationFile;
			return basePath && isInstrumentationFile ? `globalThis.${TUNNEL_BASE_PATH_GLOBAL} = ${stringifyForCodeInjection(basePath)};` : "";
		},
		async config(config, { command }) {
			const instrumentationFilePath = options.instrumentation || "./src/instrument.server.ts";
			const router = config.router;
			const { rollupOptions, rolldownOptions, ...build } = config.build || {};
			const bundlerOptionsKey = rolldownOptions ? "rolldownOptions" : "rollupOptions";
			const bundlerOptions = rolldownOptions || rollupOptions || {};
			const input = [...bundlerOptions.input || []];
			if (command !== "build" || router.target !== "server" || router.name === "server-fns") return config;
			try {
				await fs.promises.access(instrumentationFilePath, fs.constants.F_OK);
			} catch (error) {
				consoleSandbox(() => {
					console.warn(`[BugTrack SolidStart Plugin] Could not access \`${instrumentationFilePath}\`, please make sure it exists.`, error);
				});
				return config;
			}
			instrumentationFile = path.resolve(router.root, instrumentationFilePath);
			input.push(instrumentationFile);
			return {
				...config,
				build: {
					...build,
					[bundlerOptionsKey]: {
						...bundlerOptions,
						input
					}
				}
			};
		}
	};
}
export { makeBuildInstrumentationFilePlugin };

//# sourceMappingURL=buildInstrumentationFile.js.map