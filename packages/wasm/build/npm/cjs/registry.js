const require_wasmNameSection = require("./wasmNameSection.js");
// src/registry.ts
const IMAGES = [];
/**
* Returns the extracted meta information from a web assembly module that
* BugTrack uses to identify debug images.
*
* @param module
*/
function getModuleInfo(module) {
	const buildIds = WebAssembly.Module.customSections(module, "build_id");
	let buildId = null;
	let debugFile = null;
	const buildId0 = buildIds[0];
	if (buildId0) {
		const payload = new Uint8Array(buildId0);
		const firstBuildId = payload.length === 17 && payload[0] === 16 ? payload.subarray(1) : payload;
		buildId = Array.from(firstBuildId).reduce((acc, x) => {
			return acc + x.toString(16).padStart(2, "0");
		}, "");
	}
	const externalDebugInfo0 = WebAssembly.Module.customSections(module, "external_debug_info")[0];
	if (externalDebugInfo0) {
		const firstExternalDebugInfo = new Uint8Array(externalDebugInfo0);
		debugFile = new TextDecoder("utf-8").decode(firstExternalDebugInfo);
	}
	let moduleName = null;
	try {
		const nameSection0 = WebAssembly.Module.customSections(module, "name")[0];
		if (nameSection0) moduleName = require_wasmNameSection.parseNameSectionModuleName(nameSection0);
	} catch {
		moduleName = null;
	}
	return {
		buildId,
		debugFile,
		moduleName
	};
}
/**
* Records a module and returns the created debug image.
*/
function registerModule(module, url) {
	const { buildId, debugFile, moduleName } = getModuleInfo(module);
	if (!buildId) return null;
	const oldIdx = getImage(url);
	if (oldIdx >= 0) IMAGES.splice(oldIdx, 1);
	let debugFileUrl = null;
	if (debugFile) try {
		debugFileUrl = new URL(debugFile, url).href;
	} catch {}
	const image = {
		type: "wasm",
		code_id: buildId,
		code_file: url,
		debug_file: debugFileUrl,
		debug_id: `${buildId.padEnd(32, "0").slice(0, 32)}0`
	};
	if (moduleName) image.moduleName = moduleName;
	IMAGES.push(image);
	return image;
}
/**
* Returns all known images.
*/
function getImages() {
	return IMAGES;
}
/**
* Debug image payload for BugTrack: protocol fields only (no internal `moduleName`).
*/
function toProtocolDebugImage(image) {
	const { moduleName: _moduleName, ...protocol } = image;
	return protocol;
}
/**
* Looks up an image by URL.
*
* @param url the URL of the WebAssembly module.
*/
function getImage(url) {
	return IMAGES.findIndex((image) => {
		return image.type === "wasm" && image.code_file === url;
	});
}
exports.IMAGES = IMAGES;
exports.getImage = getImage;
exports.getImages = getImages;
exports.getModuleInfo = getModuleInfo;
exports.registerModule = registerModule;
exports.toProtocolDebugImage = toProtocolDebugImage;

//# sourceMappingURL=registry.js.map