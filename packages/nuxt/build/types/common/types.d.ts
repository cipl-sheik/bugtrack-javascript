import type { BuildTimeOptionsBase } from '@bugtrack/core';
import type { init as initNode } from '@bugtrack/node';
import type { init as initVue } from '@bugtrack/vue';
export type BugTrackNuxtClientOptions = Omit<Parameters<typeof initVue>[0] & object, 'app'>;
export type BugTrackNuxtServerOptions = Parameters<typeof initNode>[0] & {
    /**
     * Enables the BugTrack error handler for the Nitro error hook.
     *
     * When enabled, exceptions are automatically sent to BugTrack with additional data such as the transaction name and Nitro error context.
     * It's recommended to keep this enabled unless you need to implement a custom error handler.
     *
     * If you need a custom implementation, disable this option and refer to the default handler as a reference:
     * https://github.com/bugtrack/bugtrack-javascript/blob/da8ba8d77a28b43da5014acc8dd98906d2180cc1/packages/nuxt/src/runtime/plugins/bugtrack.server.ts#L20-L46
     *
     * @default true
     */
    enableNitroErrorHandler?: boolean;
};
/**
 *  Build options for the BugTrack module. These options are used during build-time by the BugTrack SDK.
 */
export type BugTrackNuxtModuleOptions = BuildTimeOptionsBase & {
    /**
     * Enable the BugTrack Nuxt Module.
     *
     * @default true
     */
    enabled?: boolean;
    /**
     *
     * Enables (partial) server tracing by automatically injecting BugTrack for environments where modifying the node option `--import` is not possible.
     *
     * **DO NOT** add the node CLI flag `--import` in your node start script, when auto-injecting BugTrack.
     * This would initialize BugTrack twice on the server-side and this leads to unexpected issues.
     *
     * ---
     *
     * **"top-level-import"**
     *
     * Enabling basic server tracing with top-level import can be used for environments where modifying the node option `--import` is not possible.
     * However, enabling this option only supports limited tracing instrumentation. Only http traces will be collected (but no database-specific traces etc.).
     *
     * If `"top-level-import"` is enabled, the BugTrack SDK will import the BugTrack server config at the top of the server entry file to load the SDK on the server.
     *
     * ---
     * **"experimental_dynamic-import"**
     *
     * Wraps the server entry file with a dynamic `import()`. This will make it possible to preload BugTrack and register
     * necessary hooks before other code runs. (Node docs: https://nodejs.org/api/module.html#enabling)
     *
     * If `"experimental_dynamic-import"` is enabled, the BugTrack SDK wraps the server entry file with `import()`.
     *
     * @default undefined
     *
     * @deprecated The BugTrack server config is bundled into the Nitro server build by default now and
     * initializes itself at server startup — no `node --import` preload and no inject mode needed.
     * Remove this option to use the default behavior. It will be removed in a future major version.
     */
    autoInjectServerBugTrack?: 'top-level-import' | 'experimental_dynamic-import';
    /**
     * Provide the resolved path to a custom BugTrack client config file.
     *
     * If not provided, the default location (`<projectRoot>/bugtrack.(client|server).config.(js|ts)`) will be used to look up the config file.
     * If there is no file at the default location either, the SDK won't be initialized.
     *
     * Resolves the full path to a file or directory, respecting Nuxt alias and extensions options.
     * @example
     *
     * ```ts
     * bugtrack: {
     *   configDir: '~/bugtrack-config',
     *   // BugTrack will search for `<rootDir>/<srcDir>/bugtrack-config/bugtrack.(client|server).config.(js|ts)` files.
     * }
     * ```
     */
    configDir?: string;
    /**
     * When `autoInjectServerBugTrack` is set to `"experimental_dynamic-import"`, the SDK will wrap your Nitro server entrypoint
     * with a dynamic `import()` to ensure all dependencies can be properly instrumented. Any previous exports from the entrypoint are still exported.
     * Most exports of the server entrypoint are serverless functions and those are wrapped by BugTrack. Other exports stay as-is.
     *
     * By default, the SDK will wrap the default export as well as a `handler` or `server` export from the entrypoint.
     * If your server has a different main export that is used to run the server, you can overwrite this by providing an array of export names to wrap.
     * Any wrapped export is expected to be an async function.
     *
     * @default ['default', 'handler', 'server']
     *
     * @deprecated Only used with the deprecated `autoInjectServerBugTrack: 'experimental_dynamic-import'`
     * mode. It will be removed in a future major version together with that mode.
     */
    experimental_entrypointWrappedFunctions?: string[];
    /**
     * Options that are experimental and can change in a minor release.
     */
    _experimental?: {
        /**
         * Monitors the cron jobs of `vercel.json` and of `nitro.vercel.config.crons` with BugTrack Crons when the app is
         * built on Vercel. The monitor slug is the path of the cron job.
         *
         * Needs tracing (any sample rate), because a check-in starts and ends with the span of the cron request.
         *
         * @default false
         */
        vercelCronsMonitoring?: boolean;
    };
};
//# sourceMappingURL=types.d.ts.map