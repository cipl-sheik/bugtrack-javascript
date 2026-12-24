import type { Nitro } from 'nitropack';
import type { BugTrackSolidStartPluginOptions } from '../vite/types';
import type { RollupConfig } from './types';
export declare const staticHostPresets: string[];
export declare const serverFilePresets: string[];
/**
 * Copies the server preload into the Nitro output.
 */
export declare function addInstrumentationFileToBuild(nitro: Nitro): Promise<void>;
/**
 * Adds an `instrument.server.mjs` import to the top of the server entry file.
 *
 * This is meant as an escape hatch and should only be used in environments where
 * it's not possible to `--import` the file instead as it comes with a limited
 * tracing experience, only collecting http traces.
 */
export declare function addBugTrackTopImport(nitro: Nitro): Promise<void>;
/**
 * This function modifies the Rollup configuration to include a plugin that wraps the entry file with a dynamic import (`import()`)
 * and adds the BugTrack server config with the static `import` declaration.
 *
 * With this, the BugTrack server config can be loaded before all other modules of the application.
 * See: https://nodejs.org/api/module.html#enabling
 */
export declare function addDynamicImportEntryFileWrapper({ nitro, rollupConfig, bugtrackPluginOptions, }: {
    nitro: Nitro;
    rollupConfig: RollupConfig;
    bugtrackPluginOptions: Omit<BugTrackSolidStartPluginOptions, 'experimental_entrypointWrappedFunctions'> & Required<Pick<BugTrackSolidStartPluginOptions, 'experimental_entrypointWrappedFunctions'>>;
}): Promise<void>;
//# sourceMappingURL=addInstrumentation.d.ts.map