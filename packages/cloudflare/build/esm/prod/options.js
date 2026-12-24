import { GLOBAL_OBJ, _INTERNAL_captureOptionsSetByUser, envToBool, isObjectLike } from "@bugtrack/core";
// src/options.ts
/**
* Checks if the value is a valid CF_VERSION_METADATA binding.
*/
function isVersionMetadata(value) {
	return isObjectLike(value) && "id" in value && typeof value.id === "string";
}
function getEnvVar(env, varName) {
	return isObjectLike(env) && varName in env && typeof env[varName] === "string" ? env[varName] : void 0;
}
/**
* Merges the options passed in from the user with the options we read from
* the Cloudflare `env` environment variable object.
*
* Release is determined with the following priority (highest to lowest):
* 1. User-provided release option
* 2. BUGTRACK_RELEASE environment variable
* 3. The release that a BugTrack bundler plugin injected into the build (`globalThis.BUGTRACK_RELEASE.id`)
* 4. CF_VERSION_METADATA.id binding (if configured in the wrangler config)
*
* @param options - The options passed in from the user.
* @param env - The environment variables.
*
* @returns The final options.
*/
function getFinalOptions(options = {}, env) {
	const userOptions = _INTERNAL_captureOptionsSetByUser(options);
	if (!isObjectLike(env)) return userOptions;
	const release = "BUGTRACK_RELEASE" in env && typeof env.BUGTRACK_RELEASE === "string" ? env.BUGTRACK_RELEASE : GLOBAL_OBJ.BUGTRACK_RELEASE?.id || ("CF_VERSION_METADATA" in env && isVersionMetadata(env.CF_VERSION_METADATA) ? env.CF_VERSION_METADATA.id : void 0);
	const tracesSampleRate = userOptions.tracesSampleRate ?? parseFloat(getEnvVar(env, "BUGTRACK_TRACES_SAMPLE_RATE") ?? "");
	return {
		release,
		...userOptions,
		dsn: userOptions.dsn ?? getEnvVar(env, "BUGTRACK_DSN"),
		environment: userOptions.environment ?? getEnvVar(env, "BUGTRACK_ENVIRONMENT"),
		serverName: userOptions.serverName ?? getEnvVar(env, "BUGTRACK_NAME"),
		tracesSampleRate: isFinite(tracesSampleRate) ? tracesSampleRate : void 0,
		debug: userOptions.debug ?? envToBool(getEnvVar(env, "BUGTRACK_DEBUG")),
		tunnel: userOptions.tunnel ?? getEnvVar(env, "BUGTRACK_TUNNEL"),
		traceLifecycle: userOptions.traceLifecycle ?? getTraceLifecycleFromEnv(getEnvVar(env, "BUGTRACK_TRACE_LIFECYCLE"))
	};
}
function getTraceLifecycleFromEnv(envVar) {
	return envVar === "stream" || envVar === "static" ? envVar : void 0;
}
export { getFinalOptions };

//# sourceMappingURL=options.js.map