let _bugtrack_core = require("@bugtrack/core");
// src/patchWasmResponse.ts
/**
* Streaming wasm registration (`instantiateStreaming` / `compileStreaming`) reads the module URL
* from `Response.url`. Non-streaming paths (`WebAssembly.instantiate` / `compile` with bytes) only
* receive a buffer, no URL, so registration would otherwise be skipped.
*
* This module patches `Response.prototype.arrayBuffer` and `bytes` so that when wasm is fetched
* and then loaded from bytes, we can map the resulting `ArrayBuffer` back to the fetch URL via
* `getWasmSourceUrl()` and register the module in `patchNonStreamingWebAssembly`.
*/
const wasmSourceUrls = /* @__PURE__ */ new WeakMap();
let responseReadersPatched = false;
/**
* Resolves a wasm source buffer back to its fetch URL, when known.
*/
function getWasmSourceUrl(source) {
	const buffer = toArrayBuffer(source);
	if (!buffer) return;
	return wasmSourceUrls.get(buffer);
}
function toArrayBuffer(source) {
	if (source instanceof ArrayBuffer) return source;
	if (ArrayBuffer.isView(source)) {
		const { buffer } = source;
		return buffer instanceof ArrayBuffer ? buffer : void 0;
	}
}
function looksLikeWasmResponse(response) {
	if (response.headers.get("content-type")?.includes("application/wasm")) return true;
	const { url } = response;
	return Boolean(url && /\.wasm(?:\?|#|$)/i.test(url));
}
/**
* Runs inside the caller's `arrayBuffer()` / `bytes()` promise chain, so it must never throw:
* a failure here would reject a body read that has nothing to do with wasm.
*/
function tagResponseSource(response, source) {
	try {
		const buffer = toArrayBuffer(source);
		if (buffer && response.url && looksLikeWasmResponse(response)) wasmSourceUrls.set(buffer, response.url);
	} catch {}
}
/**
* Patches Response body readers so wasm bytes remember their fetch URL.
*/
function patchWasmResponseBodyReaders() {
	if (responseReadersPatched || typeof Response === "undefined") return;
	responseReadersPatched = true;
	(0, _bugtrack_core.fill)(Response.prototype, "arrayBuffer", (original) => {
		return function arrayBuffer() {
			return original.call(this).then((buffer) => {
				tagResponseSource(this, buffer);
				return buffer;
			});
		};
	});
	(0, _bugtrack_core.fill)(Response.prototype, "bytes", (original) => {
		return function bytes() {
			return original.call(this).then((bytes) => {
				tagResponseSource(this, bytes);
				return bytes;
			});
		};
	});
}
exports.getWasmSourceUrl = getWasmSourceUrl;
exports.patchWasmResponseBodyReaders = patchWasmResponseBodyReaders;

//# sourceMappingURL=patchWasmResponse.js.map