let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
const require_helpers = require("../helpers.js");
// src/profiling/utils.ts
const isMainThread = "window" in _bugtrack_core.GLOBAL_OBJ && _bugtrack_core.GLOBAL_OBJ.window === _bugtrack_core.GLOBAL_OBJ && typeof importScripts === "undefined";
const PROFILER_THREAD_ID_STRING = String(0);
const PROFILER_THREAD_NAME = isMainThread ? "main" : "worker";
/**
* Create a profile chunk envelope item
*/
function createProfileChunkPayload(jsSelfProfile, client, profilerId) {
	if (jsSelfProfile == null) throw new TypeError(`Cannot construct profiling event envelope without a valid profile. Got ${jsSelfProfile} instead.`);
	const continuousProfile = convertToContinuousProfile(jsSelfProfile);
	const options = client.getOptions();
	const sdk = client.getSdkMetadata?.()?.sdk;
	return {
		chunk_id: (0, _bugtrack_core.uuid4)(),
		client_sdk: {
			name: sdk?.name ?? "bugtrack.javascript.browser",
			version: sdk?.version ?? "0.0.0"
		},
		profiler_id: profilerId || (0, _bugtrack_core.uuid4)(),
		platform: "javascript",
		version: "2",
		release: options.release ?? "",
		environment: options.environment ?? "production",
		debug_meta: { images: applyDebugMetadata(jsSelfProfile.resources) },
		profile: continuousProfile
	};
}
/**
* Validate a profile chunk against the Sample Format V2 requirements.
* https://develop.bugtrack.dev/sdk/telemetry/profiles/sample-format-v2/
* - Presence of samples, stacks, frames
* - Required metadata fields
*/
function validateProfileChunk(chunk) {
	try {
		if (!chunk || typeof chunk !== "object") return { reason: "chunk is not an object" };
		const isHex32 = (val) => typeof val === "string" && /^[a-f0-9]{32}$/.test(val);
		if (!isHex32(chunk.profiler_id)) return { reason: "missing or invalid profiler_id" };
		if (!isHex32(chunk.chunk_id)) return { reason: "missing or invalid chunk_id" };
		if (!chunk.client_sdk) return { reason: "missing client_sdk metadata" };
		const profile = chunk.profile;
		if (!profile) return { reason: "missing profile data" };
		if (!Array.isArray(profile.frames) || !profile.frames.length) return { reason: "profile has no frames" };
		if (!Array.isArray(profile.stacks) || !profile.stacks.length) return { reason: "profile has no stacks" };
		if (!Array.isArray(profile.samples) || !profile.samples.length) return { reason: "profile has no samples" };
		return { valid: true };
	} catch (e) {
		return { reason: `unknown validation error: ${e}` };
	}
}
const MAX_CHUNK_DURATION_MS = 6e4;
/**
* Convert from JSSelfProfile format to ContinuousThreadCpuProfile format.
*/
function convertToContinuousProfile(input) {
	const frames = [];
	for (let i = 0; i < input.frames.length; i++) {
		const frame = input.frames[i];
		if (!frame) continue;
		frames[i] = {
			function: frame.name,
			abs_path: typeof frame.resourceId === "number" ? input.resources[frame.resourceId] : void 0,
			lineno: frame.line,
			colno: frame.column
		};
	}
	const stacks = [];
	for (let i = 0; i < input.stacks.length; i++) {
		const stackHead = input.stacks[i];
		if (!stackHead) continue;
		const list = [];
		let current = stackHead;
		while (current) {
			list.push(current.frameId);
			current = current.parentId === void 0 ? void 0 : input.stacks[current.parentId];
		}
		stacks[i] = list;
	}
	const emptyStackId = input.stacks.length;
	const samples = [];
	const firstTimestamp = input.samples[0]?.timestamp ?? 0;
	for (let i = 0; i < input.samples.length; i++) {
		const sample = input.samples[i];
		if (!sample) continue;
		if (sample.timestamp - firstTimestamp > MAX_CHUNK_DURATION_MS) break;
		const stackId = sample.stackId ?? emptyStackId;
		if (stackId === emptyStackId) stacks[emptyStackId] ?? (stacks[emptyStackId] = []);
		const timestampSeconds = (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(sample.timestamp);
		samples[i] = {
			stack_id: stackId,
			thread_id: PROFILER_THREAD_ID_STRING,
			timestamp: timestampSeconds
		};
	}
	return {
		frames,
		stacks,
		samples,
		thread_metadata: { [PROFILER_THREAD_ID_STRING]: { name: PROFILER_THREAD_NAME } }
	};
}
/**
* Applies debug meta data to an event from a list of paths to resources (sourcemaps)
*/
function applyDebugMetadata(resource_paths) {
	const stackParser = ((0, _bugtrack_core.getClient)()?.getOptions())?.stackParser;
	if (!stackParser) return [];
	return (0, _bugtrack_core.getDebugImagesForResources)(stackParser, resource_paths);
}
/**
* Checks the given sample rate to make sure it is valid type and value (a boolean, or a number between 0 and 1).
*/
function isValidSampleRate(rate) {
	if (typeof rate !== "number" && typeof rate !== "boolean" || typeof rate === "number" && isNaN(rate)) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn(`[Profiling] Invalid sample rate. Sample rate must be a boolean or a number between 0 and 1. Got ${JSON.stringify(rate)} of type ${JSON.stringify(typeof rate)}.`);
		return false;
	}
	if (rate === true || rate === false) return true;
	if (rate < 0 || rate > 1) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn(`[Profiling] Invalid sample rate. Sample rate must be between 0 and 1. Got ${rate}.`);
		return false;
	}
	return true;
}
let PROFILING_CONSTRUCTOR_FAILED = false;
const SAMPLE_BUFFER_DURATION_MS = 4e4;
/**
* Check if profiler constructor is available.
* @param maybeProfiler
*/
function isJSProfilerSupported(maybeProfiler) {
	return typeof maybeProfiler === "function";
}
/**
* Starts the profiler and returns the profiler instance.
*/
function startJSSelfProfile() {
	const JSProfilerConstructor = require_helpers.WINDOW.Profiler;
	if (!isJSProfilerSupported(JSProfilerConstructor)) {
		if (require_debug_build.DEBUG_BUILD) _bugtrack_core.debug.log("[Profiling] Profiling is not supported by this browser, Profiler interface missing on window object.");
		return;
	}
	const samplingIntervalMS = 10;
	const maxSamples = Math.floor(SAMPLE_BUFFER_DURATION_MS / samplingIntervalMS);
	try {
		return new JSProfilerConstructor({
			sampleInterval: samplingIntervalMS,
			maxBufferSize: maxSamples
		});
	} catch (e) {
		if (require_debug_build.DEBUG_BUILD) {
			_bugtrack_core.debug.log("[Profiling] Failed to start the JS Profiler. This is likely due to a missing `Document-Policy` response header: `js-profiling`, or `js-profiling-mode=eager|lazy` in browsers that support it.", e);
			_bugtrack_core.debug.log("[Profiling] Disabling profiling for current user session.");
		}
		PROFILING_CONSTRUCTOR_FAILED = true;
	}
}
/**
* Determine if a profile should be created for the current session.
*/
function shouldProfileSession(options) {
	if (PROFILING_CONSTRUCTOR_FAILED) {
		if (require_debug_build.DEBUG_BUILD) _bugtrack_core.debug.log("[Profiling] Profiling has been disabled for the duration of the current user session as the JS Profiler could not be started.");
		return false;
	}
	if (options.profileLifecycle !== "trace" && options.profileLifecycle !== "manual") {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("[Profiling] Session not sampled. Invalid `profileLifecycle` option.");
		return false;
	}
	const profileSessionSampleRate = options.profileSessionSampleRate;
	if (!isValidSampleRate(profileSessionSampleRate)) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("[Profiling] Discarding profile because of invalid profileSessionSampleRate.");
		return false;
	}
	if (!profileSessionSampleRate) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("[Profiling] Discarding profile because profileSessionSampleRate is not defined or set to 0");
		return false;
	}
	return Math.random() <= profileSessionSampleRate;
}
function setThreadAttributes(span) {
	span.setAttribute(_bugtrack_conventions_attributes.THREAD_ID, PROFILER_THREAD_ID_STRING);
	span.setAttribute(_bugtrack_conventions_attributes.THREAD_NAME, PROFILER_THREAD_NAME);
}
exports.PROFILER_THREAD_ID_STRING = PROFILER_THREAD_ID_STRING;
exports.PROFILER_THREAD_NAME = PROFILER_THREAD_NAME;
exports.applyDebugMetadata = applyDebugMetadata;
exports.createProfileChunkPayload = createProfileChunkPayload;
exports.isValidSampleRate = isValidSampleRate;
exports.setThreadAttributes = setThreadAttributes;
exports.shouldProfileSession = shouldProfileSession;
exports.startJSSelfProfile = startJSSelfProfile;
exports.validateProfileChunk = validateProfileChunk;

//# sourceMappingURL=utils.js.map