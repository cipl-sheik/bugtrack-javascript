Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_core = require("@bugtrack/core");
const require_matchSyntheticWasmFilename = require("./matchSyntheticWasmFilename.js");
const require_patchWebAssembly = require("./patchWebAssembly.js");
const require_registry = require("./registry.js");
// src/index.ts
const INTEGRATION_NAME = "Wasm";
const BUNDLER_PLUGIN_APP_KEY_PREFIX = "_bugtrackBundlerPluginAppKey:";
const WINDOW = _bugtrack_core.GLOBAL_OBJ;
const _wasmIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setupOnce() {
			require_patchWebAssembly.patchWebAssembly(require_registry.registerModule);
		},
		processEvent(event) {
			let hasAtLeastOneWasmFrameWithImage = false;
			const existingImagesCount = event.debug_meta?.images?.length || 0;
			if (event.exception?.values) event.exception.values.forEach((exception) => {
				if (exception.stacktrace?.frames) hasAtLeastOneWasmFrameWithImage = patchFrames(exception.stacktrace.frames, options.applicationKey, existingImagesCount) || hasAtLeastOneWasmFrameWithImage;
			});
			if (hasAtLeastOneWasmFrameWithImage) {
				event.debug_meta = event.debug_meta || {};
				const mainThreadImages = require_registry.getImages().map(require_registry.toProtocolDebugImage);
				const workerImages = (WINDOW._bugtrackWasmImages || []).map(require_registry.toProtocolDebugImage);
				event.debug_meta.images = [
					...event.debug_meta.images || [],
					...mainThreadImages,
					...workerImages
				];
			}
			return event;
		}
	};
});
/**
* Adds debug information to WebAssembly stack frames, so BugTrack can symbolicate them with the debug files you
* upload.
*/
const wasmIntegration = (0, _bugtrack_core.defineIntegration)(_wasmIntegration);
const PARSER_REGEX = /^(.*?):wasm-function\[\d+\]:(0x[a-fA-F0-9]+)$/;
/**
* Patches a list of stackframes with wasm data needed for server-side symbolication
* if applicable. Returns true if the provided list of stack frames had at least one
* matching registered image.
*
* @param frames - Stack frames to patch
* @param applicationKey - Optional key for third-party error filtering
* @param existingImagesOffset - Number of existing debug images that will be prepended
*                               to the final images array (used to calculate correct addr_mode indices)
*/
function patchFrames(frames, applicationKey, existingImagesOffset = 0) {
	let hasAtLeastOneWasmFrameWithImage = false;
	frames.forEach((frame) => {
		if (!frame.filename) return;
		const split = frame.filename.split("(");
		let match = split[split.length - 1].match(PARSER_REGEX);
		if (!match) match = frame.filename.match(PARSER_REGEX);
		if (match) {
			let index = require_registry.getImage(match[1]);
			let workerImageIndex = getWorkerImage(match[1]);
			frame.instruction_addr = match[2];
			frame.filename = match[1];
			frame.platform = "native";
			if (applicationKey) frame.module_metadata = {
				...frame.module_metadata,
				[`${BUNDLER_PLUGIN_APP_KEY_PREFIX}${applicationKey}`]: true
			};
			if (index < 0 && workerImageIndex < 0) {
				const unique = require_matchSyntheticWasmFilename.uniqueImageForSyntheticFilename(match[1], require_registry.getImages(), WINDOW._bugtrackWasmImages || []);
				if (unique) {
					frame.filename = unique.codeFile;
					if (unique.worker) workerImageIndex = unique.index;
					else index = unique.index;
				}
			}
			if (index >= 0) {
				frame.addr_mode = `rel:${existingImagesOffset + index}`;
				hasAtLeastOneWasmFrameWithImage = true;
			} else if (workerImageIndex >= 0) {
				frame.addr_mode = `rel:${existingImagesOffset + require_registry.getImages().length + workerImageIndex}`;
				hasAtLeastOneWasmFrameWithImage = true;
			}
		}
	});
	return hasAtLeastOneWasmFrameWithImage;
}
/**
* Looks up an image by URL in worker images.
*/
function getWorkerImage(url) {
	return (WINDOW._bugtrackWasmImages || []).findIndex((image) => {
		return image.type === "wasm" && image.code_file === url;
	});
}
/**
* Use this function to register WASM support in a web worker.
*
* This function will:
* - Patch WebAssembly.instantiateStreaming and WebAssembly.compileStreaming in the worker
* - Forward WASM debug images to the parent thread for symbolication
*
* @param options {RegisterWebWorkerWasmOptions} Options:
*   - `self`: The worker's global scope (self).
*/
function registerWebWorkerWasm({ self }) {
	require_patchWebAssembly.patchWebAssembly((module, url) => {
		const image = require_registry.registerModule(module, url);
		if (image) self.postMessage({
			_bugtrackMessage: true,
			_bugtrackWasmImages: [image]
		});
	});
}
exports.patchFrames = patchFrames;
exports.registerWebWorkerWasm = registerWebWorkerWasm;
exports.wasmIntegration = wasmIntegration;

//# sourceMappingURL=index.js.map