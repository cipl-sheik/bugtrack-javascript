import type { Nuxt } from '@nuxt/schema';
import type { Nitro } from 'nitropack';
import type { InputPluginOption } from 'rollup';
import type { BugTrackNuxtModuleOptions } from '../common/types';
/**
 *  Adds the `bugtrack.server.config.ts` file as `bugtrack.server.config.mjs` to the `.output` directory to be able to reference this file in the node --import option.
 *
 *  By adding a Rollup plugin to the Nitro Rollup options, the BugTrack server config is transpiled and emitted to the server build.
 */
export declare function addServerConfigToBuild(moduleOptions: BugTrackNuxtModuleOptions, nitro: Nitro, serverConfigFile: string): void;
/**
 *  Adds the BugTrack server config import at the top of the server entry file to load the SDK on the server.
 *  This is necessary for environments where modifying the node option `--import` is not possible.
 *  However, only limited tracing instrumentation is supported when doing this.
 */
export declare function addBugTrackTopImport(moduleOptions: BugTrackNuxtModuleOptions, nitro: Nitro): void;
/**
 * Registers a Nitro plugin that statically imports the BugTrack server config, so the SDK initializes
 * at server startup without a `node --import` preload.
 *
 * On a Cloudflare preset, it removes the plugin again. It warns then only when the app has no
 * `bugtrack.cloudflare.config` file (`hasCloudflareOptionsFile`), because an app with both files can build for Node and
 * for Cloudflare.
 */
export declare function addServerConfigPlugin(nuxt: Nuxt, serverConfigFile: string, isLegacyNitro: boolean, hasCloudflareOptionsFile: boolean, monitorVercelCrons?: boolean): void;
/**
 * Writes a shim to the former `--import` config path, so existing `node --import` start commands
 * keep working now that the config is bundled into the server build.
 */
export declare function addServerConfigShimWithWarning(nitro: Nitro): void;
/**
 * This function modifies the Rollup configuration to include a plugin that wraps the entry file with a dynamic import (`import()`)
 * and adds the BugTrack server config with the static `import` declaration.
 *
 * With this, the BugTrack server config can be loaded before all other modules of the application.
 * See: https://nodejs.org/api/module.html#enabling
 */
export declare function addDynamicImportEntryFileWrapper(nitro: Nitro, serverConfigFile: string, moduleOptions: Omit<BugTrackNuxtModuleOptions, 'experimental_entrypointWrappedFunctions'> & Required<Pick<BugTrackNuxtModuleOptions, 'experimental_entrypointWrappedFunctions'>>): void;
/**
 * A Rollup plugin which wraps the server entry with a dynamic `import()`. This makes it possible to initialize BugTrack first
 * by using a regular `import` and load the server after that.
 * This also works with serverless `handler` functions, as it re-exports the `handler`.
 *
 * Only exported for testing.
 */
export declare function wrapEntryWithDynamicImport({ resolvedBugTrackConfigPath, experimental_entrypointWrappedFunctions, debug, }: {
    resolvedBugTrackConfigPath: string;
    experimental_entrypointWrappedFunctions: string[];
    debug?: boolean;
}): InputPluginOption;
//# sourceMappingURL=addServerConfig.d.ts.map