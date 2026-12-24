import { warnOnIgnoredAutoInstrumentOption } from "@bugtrack/bundler-plugins/core";
import { isThenable, warnOnConflictingSourceMapOptions, warnOnRemovedBuildOptions } from "@bugtrack/core";
import { showCodingAgentBuildHint } from "../agentBuildHint.js";
import { getBuildLogger } from "../buildLogger.js";
import "./constants.js";
import { getFinalConfigObject } from "./getFinalConfigObject.js";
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
	showCodingAgentBuildHint(process.cwd());
	const logWarning = (message) => getBuildLogger(bugtrackBuildOptions.silent).warn(message);
	warnOnRemovedBuildOptions(bugtrackBuildOptions, ["unstable_bugtrackWebpackPluginOptions"], logWarning);
	warnOnRemovedBuildOptions(bugtrackBuildOptions.webpack, ["unstable_bugtrackWebpackPluginOptions"], logWarning);
	warnOnConflictingSourceMapOptions(bugtrackBuildOptions.sourcemaps, logWarning);
	if (bugtrackBuildOptions.autoInstrument !== void 0) {
		for (const [deprecatedOption, target] of DEPRECATED_AUTO_INSTRUMENT_OPTIONS) if (bugtrackBuildOptions.webpack?.[deprecatedOption] !== void 0) warnOnIgnoredAutoInstrumentOption(`webpack.${deprecatedOption}`, `autoInstrument.${target}`, (message) => logWarning(`[@bugtrack/nextjs] ${message}`));
	}
	const castNextConfig = nextConfig || {};
	if (typeof castNextConfig === "function") return function(...webpackConfigFunctionArgs) {
		const maybePromiseNextConfig = castNextConfig.apply(this, webpackConfigFunctionArgs);
		if (isThenable(maybePromiseNextConfig)) return maybePromiseNextConfig.then((promiseResultNextConfig) => {
			return getFinalConfigObject(promiseResultNextConfig, bugtrackBuildOptions);
		});
		return getFinalConfigObject(maybePromiseNextConfig, bugtrackBuildOptions);
	};
	else return getFinalConfigObject(castNextConfig, bugtrackBuildOptions);
}
export { withBugTrackConfig };

//# sourceMappingURL=index.js.map