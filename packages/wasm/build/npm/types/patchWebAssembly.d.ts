export type RegisterModuleCallback = (module: WebAssembly.Module, url: string) => void;
/**
 * Patches the web assembly runtime.
 *
 * Every patch is guarded on its own: a missing or frozen global must neither throw out of
 * `BugTrack.init()` / `registerWebWorkerWasm()` nor keep the remaining patches from installing.
 */
export declare function patchWebAssembly(registerModule: RegisterModuleCallback): void;
/** @internal */
export declare function _resetNonStreamingPatchForTests(): void;
//# sourceMappingURL=patchWebAssembly.d.ts.map