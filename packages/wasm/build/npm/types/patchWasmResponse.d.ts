/**
 * Resolves a wasm source buffer back to its fetch URL, when known.
 */
export declare function getWasmSourceUrl(source: unknown): string | undefined;
/**
 * Patches Response body readers so wasm bytes remember their fetch URL.
 */
export declare function patchWasmResponseBodyReaders(): void;
/** @internal */
export declare function _resetResponsePatchForTests(): void;
//# sourceMappingURL=patchWasmResponse.d.ts.map