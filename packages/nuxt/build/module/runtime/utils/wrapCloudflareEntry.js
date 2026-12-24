import { instrumentDurableObjectWithBugTrack, withBugTrack } from "@bugtrack/cloudflare";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
import * as cloudflareWorkers from "cloudflare:workers";
import { getBuildAssetRequestFilters } from "./buildAssetRequestFilters.js";
import { withNuxtTracingChannelIntegration } from "./nuxtTracingChannelIntegration.js";
// src/runtime/utils/wrapCloudflareEntry.ts
/**
* Wraps the default export of the Nitro Worker entry with `withBugTrack`. Each handler runs with the `env` that
* `withBugTrack` instruments as the `env` of `cloudflare:workers`, so db0 of Nitro 3 reads instrumented D1 bindings.
* `buildAssetsPath` is `app.baseURL` + `app.buildAssetsDir`, the path of the build output that the SDK ignores.
*/
function wrapNitroCloudflareEntryWithBugTrack(optionsCallback, handler, buildAssetsPath) {
	const handlerWithEnv = Object.fromEntries(Object.entries(handler).map(([name, value]) => [name, typeof value === "function" ? (event, env, context) => runWithEnv(env, () => value.call(handler, event, env, context)) : value]));
	const optionsCallbackWithMetadata = withNuxtSdkOptions(optionsCallback);
	return withBugTrack((env) => {
		const options = optionsCallbackWithMetadata(env);
		return {
			...options,
			ignoreSpans: [...options.ignoreSpans || [], ...getBuildAssetRequestFilters(buildAssetsPath)]
		};
	}, handlerWithEnv);
}
/**
* Wraps the Durable Object class of the Nitro Worker entry with `instrumentDurableObjectWithBugTrack`. Each method runs
* with the instrumented `this.env` as the `env` of `cloudflare:workers`.
*/
function wrapNitroDurableObjectWithBugTrack(optionsCallback, NitroDurableObject) {
	class NitroDurableObjectWithEnv extends NitroDurableObject {}
	for (const name of Object.getOwnPropertyNames(NitroDurableObject.prototype)) {
		const method = Object.getOwnPropertyDescriptor(NitroDurableObject.prototype, name)?.value;
		if (name === "constructor" || typeof method !== "function") continue;
		const { [name]: methodWithEnv } = { [name](...args) {
			return runWithEnv(this.env, () => method.apply(this, args));
		} };
		Object.defineProperty(NitroDurableObjectWithEnv.prototype, name, {
			value: methodWithEnv,
			writable: true,
			configurable: true
		});
	}
	return instrumentDurableObjectWithBugTrack(withNuxtSdkOptions(optionsCallback), NitroDurableObjectWithEnv);
}
function runWithEnv(env, callback) {
	const { withEnv } = cloudflareWorkers;
	return withEnv && env !== void 0 && !readsFromWorkersEnv(env, withEnv) ? withEnv(env, callback) : callback();
}
/**
* `@cloudflare/vitest-plugin` calls the handlers with the `env` of `cloudflare:workers`, and `withBugTrack` passes on a
* proxy of it, so an identity check does not find it. That `env` reads from the value of `withEnv`. As that value, it
* would read from itself without end.
*/
function readsFromWorkersEnv(env, withEnv) {
	const probe = Symbol();
	return withEnv({ [probe]: true }, () => env[probe] === true);
}
function withNuxtSdkOptions(optionsCallback) {
	return (env) => {
		const userOptions = _INTERNAL_captureOptionsSetByUser({ ...optionsCallback(env) });
		const options = {
			...userOptions,
			integrations: withNuxtTracingChannelIntegration(userOptions.integrations)
		};
		applySdkMetadata(options, "nuxt", ["nuxt", "cloudflare"]);
		return options;
	};
}
export { wrapNitroCloudflareEntryWithBugTrack, wrapNitroDurableObjectWithBugTrack };
