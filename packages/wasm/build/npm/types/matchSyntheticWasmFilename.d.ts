import type { RegisteredWasmImage } from './registry';
/**
 * Maps Chrome `wasm://wasm/<name>-<hash>` frames to a registered `code_file`.
 *
 * V8 builds the label from the wasm `name` section, which is parsed into
 * `moduleName` at registration. A hit is accepted only when every image with
 * that name shares one `debug_id`, since a page and a worker can register the
 * same binary under different URLs.
 *
 * Hash-only `wasm://wasm/<hash>` labels carry no name and are not mapped
 * (see #23781).
 */
export type SyntheticWasmImageHit = {
    index: number;
    worker: boolean;
    codeFile: string;
};
/**
 * Module name from Chrome's label: `wasm://wasm/demo.wasm-000197f6` → `demo.wasm`.
 *
 * V8 appends the `-<hash>` suffix only after a module name. A label without
 * it is hash-only and yields `undefined`, so a hex-looking module name such
 * as `ed25519` is still returned.
 */
export declare function syntheticModuleName(filename: string): string | undefined;
export declare function uniqueImageForSyntheticFilename(filename: string, pageImages: ReadonlyArray<RegisteredWasmImage>, workerImages: ReadonlyArray<RegisteredWasmImage>): SyntheticWasmImageHit | undefined;
//# sourceMappingURL=matchSyntheticWasmFilename.d.ts.map