let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_core = require("@bugtrack/core");
const require_agentBuildHint = require("../agentBuildHint.js");
const require_buildLogger = require("../buildLogger.js");
require("./constants.js");
const require_getFinalConfigObject = require("./getFinalConfigObject.js");
// src/config/withBugTrackConfig/index.ts
const DEPRECATED_AUTO_INSTRUMENT_OPTIONS = [
	["autoInstrumentServerFunctions", "serverFunctions"],
	["autoInstrumentMiddleware", "middleware"],
	["autoInstrumentAppDirectory", "appDirectory"]
];
/**
* Wraps a user's Next.js config and applies BugTrack build-time behavior (instrumentation + sourcemap upload).
*
* Supports both object and function Next.js configs.
*
* @param nextConfig - The user's exported Next.js config
* @param bugtrackBuildOptions - Options to configure BugTrack's build-time behavior
* @returns The wrapped Next.js config (same shape as the input)
*/
function withBugTrackConfig(nextConfig, bugtrackBuildOptions = {}) {
	require_agentBuildHint.showCodingAgentBuildHint(process.cwd());
	const logWarning = (message) => require_buildLogger.getBuildLogger(bugtrackBuildOptions.silent).warn(message);
	(0, _bugtrack_core.warnOnRemovedBuildOptions)(bugtrackBuildOptions, ["unstable_bugtrackWebpackPluginOptions"], logWarning);
	(0, _bugtrack_core.warnOnRemovedBuildOptions)(bugtrackBuildOptions.webpack, ["unstable_bugtrackWebpackPluginOptions"], logWarning);
	(0, _bugtrack_core.warnOnConflictingSourceMapOptions)(bugtrackBuildOptions.sourcemaps, logWarning);
	if (bugtrackBuildOptions.autoInstrument !== void 0) {
		for (const [deprecatedOption, target] of DEPRECATED_AUTO_INSTRUMENT_OPTIONS) if (bugtrackBuildOptions.webpack?.[deprecatedOption] !== void 0) (0, _bugtrack_bundler_plugins_core.warnOnIgnoredAutoInstrumentOption)(`webpack.${deprecatedOption}`, `autoInstrument.${target}`, (message) => logWarning(`[@bugtrack/nextjs] ${message}`));
	}
	const castNextConfig = nextConfig || {};
	if (typeof castNextConfig === "function") return function(...webpackConfigFunctionArgs) {
		const maybePromiseNextConfig = castNextConfig.apply(this, webpackConfigFunctionArgs);
		if ((0, _bugtrack_core.isThenable)(maybePromiseNextConfig)) return maybePromiseNextConfig.then((promiseResultNextConfig) => {
			return require_getFinalConfigObject.getFinalConfigObject(promiseResultNextConfig, bugtrackBuildOptions);
		});
		return require_getFinalConfigObject.getFinalConfigObject(maybePromiseNextConfig, bugtrackBuildOptions);
	};
	else return require_getFinalConfigObject.getFinalConfigObject(castNextConfig, bugtrackBuildOptions);
}
exports.withBugTrackConfig = withBugTrackConfig;

//# sourceMappingURL=index.js.map