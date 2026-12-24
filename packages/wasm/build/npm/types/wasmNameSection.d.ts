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
export declare function parseNameSectionModuleName(source: ArrayBuffer | Uint8Array): string | null;
//# sourceMappingURL=wasmNameSection.d.ts.map