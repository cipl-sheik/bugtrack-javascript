/** Global flag set by the generated runtime-flags module before the BugTrack server config evaluates. */
export declare const NUXT_DEV_MODE_FLAG = "__BUGTRACK_NUXT_DEV_MODE__";
/** Global flag set by the generated runtime-flags module during a prerender build. */
export declare const NUXT_PRERENDER_FLAG = "__BUGTRACK_NUXT_PRERENDER__";
/** Global flag set by the Nuxt server SDK after a successful `init`, to guard against a second init. */
export declare const NUXT_SERVER_INITIALIZED_FLAG = "__BUGTRACK_NUXT_SERVER_INITIALIZED__";
/** Whether the server runs in `nuxt dev`. */
export declare function isNuxtDevRuntime(): boolean;
/** Whether the server bundle is executed by the Nitro prerenderer at build time. */
export declare function isNuxtPrerenderRuntime(): boolean;
/** Whether a Nuxt server SDK `init` already ran in this process. */
export declare function isNuxtServerInitialized(): boolean;
/** Records that the Nuxt server SDK initialized in this process. */
export declare function markNuxtServerInitialized(): void;
//# sourceMappingURL=devMode.d.ts.map