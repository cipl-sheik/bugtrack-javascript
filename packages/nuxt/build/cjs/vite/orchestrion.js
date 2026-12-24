let _bugtrack_server_utils_orchestrion_config = require("@bugtrack/server-utils/orchestrion/config");
let _bugtrack_server_utils_orchestrion_rollup = require("@bugtrack/server-utils/orchestrion/rollup");
const require_utils = require("./utils.js");
// src/vite/orchestrion.ts
const IORedisDependencies = ["standard-as-callback"];
const CLOUDFLARE_DC_MODULE = "@bugtrack/cloudflare/orchestrion-diagnostics-channel";
/**
* Configures Nitro to bundle and transform dependencies that publish tracing
* events through diagnostics channels.
*
* `hasServerConfig` reflects whether a `bugtrack.server.config` file was found. On Node the SDK is
* initialized from that file, so orchestrion only makes sense when it exists. On Cloudflare the SDK
* is initialized through `withBugTrack` or `bugtrackCloudflareNitroPlugin` instead (no server config file), so the
* transform must still run there, detected via the Nitro preset.
*/
function setupOrchestrion(nuxt, serverApi, hasServerConfig, buildTimeInstrumentation) {
	if (buildTimeInstrumentation === false) return;
	nuxt.hook("nitro:config", (nitroConfig) => {
		if (nuxt.options?._prepare) return;
		if (nuxt.options?.dev) return;
		const isCloudflare = require_utils.isCloudflarePreset(nitroConfig.preset);
		if (!hasServerConfig && !isCloudflare) return;
		nitroConfig.rollupConfig ?? (nitroConfig.rollupConfig = {});
		if (nitroConfig.rollupConfig.plugins === null || nitroConfig.rollupConfig.plugins === void 0) nitroConfig.rollupConfig.plugins = [];
		else if (!Array.isArray(nitroConfig.rollupConfig.plugins)) nitroConfig.rollupConfig.plugins = [nitroConfig.rollupConfig.plugins];
		nitroConfig.rollupConfig.plugins.push((0, _bugtrack_server_utils_orchestrion_rollup.bugtrackOrchestrionPlugin)(isCloudflare ? { dcModule: CLOUDFLARE_DC_MODULE } : {}), (0, _bugtrack_server_utils_orchestrion_rollup.bugtrackCommonJSInteropPlugin)());
		if (serverApi !== "nitro3") {
			const externals = nitroConfig.externals || (nitroConfig.externals = {});
			const inline = externals.inline;
			externals.inline = [.../* @__PURE__ */ new Set([
				...Array.isArray(inline) ? inline : inline ? [inline] : [],
				..._bugtrack_server_utils_orchestrion_config.INSTRUMENTED_MODULE_NAMES,
				...IORedisDependencies
			])];
		}
		const commonJS = nitroConfig.commonJS || (nitroConfig.commonJS = {});
		const interop = (0, _bugtrack_server_utils_orchestrion_rollup.commonJSInteropOptions)();
		commonJS.requireReturnsDefault ?? (commonJS.requireReturnsDefault = interop.requireReturnsDefault);
		commonJS.ignoreTryCatch ?? (commonJS.ignoreTryCatch = interop.ignoreTryCatch);
	});
}
exports.setupOrchestrion = setupOrchestrion;

//# sourceMappingURL=orchestrion.js.map