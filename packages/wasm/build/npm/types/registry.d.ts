import type { DebugImage } from '@bugtrack/core';
export type RegisteredWasmImage = Extract<DebugImage, {
    type: 'wasm';
}> & {
    /** Internal: wasm `name` section. Used to link `wasm://` stacks; stripped before the event is sent. */
    moduleName?: string;
};
export declare const IMAGES: Array<RegisteredWasmImage>;
export interface ModuleInfo {
    buildId: string | null;
    debugFile: string | null;
    moduleName: string | null;
}
/**
 * Returns the extracted meta information from a web assembly module that
 * BugTrack uses to identify debug images.
 *
 * @param module
 */
export declare function getModuleInfo(module: WebAssembly.Module): ModuleInfo;
/**
 * Records a module and returns the created debug image.
 */
export declare function registerModule(module: WebAssembly.Module, url: string): RegisteredWasmImage | null;
/**
 * Returns all known images.
 */
export declare function getImages(): Array<RegisteredWasmImage>;
/**
 * Debug image payload for BugTrack: protocol fields only (no internal `moduleName`).
 */
export declare function toProtocolDebugImage(image: RegisteredWasmImage): DebugImage;
/**
 * Looks up an image by URL.
 *
 * @param url the URL of the WebAssembly module.
 */
export declare function getImage(url: string): number;
//# sourceMappingURL=registry.d.ts.map