// src/matchSyntheticWasmFilename.ts
/**
* Module name from Chrome's label: `wasm://wasm/demo.wasm-000197f6` → `demo.wasm`.
*
* V8 appends the `-<hash>` suffix only after a module name. A label without
* it is hash-only and yields `undefined`, so a hex-looking module name such
* as `ed25519` is still returned.
*/
function syntheticModuleName(filename) {
	const body = filename.match(/^wasm:\/\/wasm\/(.+)$/i)?.[1];
	if (!body) return;
	const name = body.replace(/-[0-9a-fA-F]{6,16}$/, "");
	return name === body ? void 0 : name;
}
function uniqueImageForSyntheticFilename(filename, pageImages, workerImages) {
	const name = syntheticModuleName(filename);
	if (!name) return;
	const hits = [];
	const consider = (images, worker) => {
		images.forEach((image, index) => {
			if (image.moduleName === name) hits.push({
				index,
				worker,
				codeFile: image.code_file,
				debugId: image.debug_id
			});
		});
	};
	consider(pageImages, false);
	consider(workerImages, true);
	const hit = hits[0];
	if (!hit || hits.some((other) => other.debugId !== hit.debugId)) return;
	return {
		index: hit.index,
		worker: hit.worker,
		codeFile: hit.codeFile
	};
}
exports.syntheticModuleName = syntheticModuleName;
exports.uniqueImageForSyntheticFilename = uniqueImageForSyntheticFilename;

//# sourceMappingURL=matchSyntheticWasmFilename.js.map