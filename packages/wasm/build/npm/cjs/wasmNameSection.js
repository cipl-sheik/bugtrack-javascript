// src/wasmNameSection.ts
/**
* Parses the wasm `name` custom section payload — the bytes
* `WebAssembly.Module.customSections(module, 'name')` returns.
*
* Chrome's buffer-compiled stacks use this module name as `wasm://wasm/<name>-<hash>`,
* which often differs from the fetch URL (wasm-bindgen `demo.wasm` vs `demo_bg.wasm`).
* Missing, stripped, or malformed sections return null. Callers then guess from
* the fetch URL basename if the name is missing or does not match the stack.
*
* @see https://webassembly.github.io/spec/core/appendix/custom.html#name-section
*/
function parseNameSectionModuleName(source) {
	try {
		return readModuleName(toBytes(source));
	} catch {
		return null;
	}
}
function toBytes(source) {
	if (source instanceof ArrayBuffer) return new Uint8Array(source);
	return new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
}
function readModuleName(bytes) {
	const cursor = { offset: 0 };
	while (cursor.offset < bytes.length) {
		const id = bytes[cursor.offset];
		cursor.offset += 1;
		if (id === void 0) return null;
		const size = readU32Leb(bytes, cursor);
		if (size === void 0 || cursor.offset + size > bytes.length) return null;
		const start = cursor.offset;
		cursor.offset += size;
		if (id === 0) return readName(bytes.subarray(start, start + size));
	}
	return null;
}
function readName(bytes) {
	const cursor = { offset: 0 };
	const length = readU32Leb(bytes, cursor);
	if (length === void 0 || length === 0 || cursor.offset + length !== bytes.length) return null;
	try {
		return new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(cursor.offset));
	} catch {
		return null;
	}
}
function readU32Leb(bytes, cursor) {
	let result = 0;
	let shift = 0;
	while (cursor.offset < bytes.length) {
		const byte = bytes[cursor.offset];
		cursor.offset += 1;
		if (byte === void 0 || shift >= 35) return;
		result |= (byte & 127) << shift;
		if ((byte & 128) === 0) return result >>> 0;
		shift += 7;
	}
}
exports.parseNameSectionModuleName = parseNameSectionModuleName;

//# sourceMappingURL=wasmNameSection.js.map