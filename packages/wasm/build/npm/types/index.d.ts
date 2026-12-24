import type { StackFrame } from '@bugtrack/core';
/**
 * Minimal interface for DedicatedWorkerGlobalScope.
 * We can't use the actual type because it breaks everyone who doesn't have {"lib": ["WebWorker"]}
 */
interface MinimalDedicatedWorkerGlobalScope {
    postMessage: (message: unknown) => void;
}
interface RegisterWebWorkerWasmOptions {
    self: MinimalDedicatedWorkerGlobalScope;
}
interface WasmIntegrationOptions {
    /**
     * Key to identify this application for third-party error filtering.
     * This key should match one of the keys provided to the `filterKeys` option
     * of the `thirdPartyErrorFilterIntegration`.
     */
    applicationKey?: string;
}
/**
 * Adds debug information to WebAssembly stack frames, so BugTrack can symbolicate them with the debug files you
 * upload.
 */
export declare const wasmIntegration: (options?: WasmIntegrationOptions | undefined) => import("@bugtrack/core").Integration & {
    name: string;
};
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
export declare function patchFrames(frames: Array<StackFrame>, applicationKey?: string, existingImagesOffset?: number): boolean;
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
export declare function registerWebWorkerWasm({ self }: RegisterWebWorkerWasmOptions): void;
export {};
//# sourceMappingURL=index.d.ts.map