import type { BugTrackVitePluginEnvironment } from '@bugtrack/bundler-plugins/vite';
import type { BuildEnvironmentOptions, Plugin } from 'vite';
import type { BugTrackTanstackStartOptions } from './bugtrackTanstackStart';
import type { SourceMapState } from './sourceMaps';
/** `nitro/vite` builds the final server in an environment with this name. */
export declare const NITRO_ENVIRONMENT = "nitro";
/** The environment Vite passes to `applyToEnvironment`. */
export type PluginEnvironment = Parameters<NonNullable<Plugin['applyToEnvironment']>>[0];
type BundlerSourceMapConfig = {
    output?: {
        sourcemap?: unknown;
    };
};
type NitroSourceMapConfig = {
    sourcemap?: unknown;
    rollupConfig?: BundlerSourceMapConfig;
    rolldownConfig?: BundlerSourceMapConfig;
};
/** The parts of the Nitro instance that this plugin uses. */
type Nitro = {
    options: {
        sourcemap: unknown;
        experimental: {
            sourcemapMinify?: false;
        };
        _c12?: {
            layers?: {
                config?: NitroSourceMapConfig | null;
            }[];
        };
    };
};
/**
 * Whether Nitro bundles the output of this environment again. With `nitro/vite`, every server environment besides
 * `nitro` is a Nitro service, such as TanStack Start's `ssr` environment.
 */
export declare function isNitroService(environment: BugTrackVitePluginEnvironment): boolean;
/**
 * Keeps the sources in the source maps of Nitro's server build. Enables these source maps, unless a Nitro config
 * source or `build.rolldownOptions.output.sourcemap` of the Vite config sets them, or the Vite config disables them.
 */
export declare function makeEnableNitroSourceMapsPlugin(options: BugTrackTanstackStartOptions, state: SourceMapState): Plugin & {
    nitro: {
        name: string;
        setup: (nitro: Nitro) => void;
    };
};
/**
 * Nitro reads the output of its services as plain code, so its source maps would end at that output. Loading the
 * service's source map with the code lets the bundler compose both maps to the original source files.
 */
export declare function makeComposeNitroServiceSourceMapsPlugin(): Plugin;
/** `output.sourcemap` of the bundler config overrides `build.sourcemap` in the build output. */
export declare function hasOutputSourceMapSetting(build: Pick<BuildEnvironmentOptions, 'rolldownOptions' | 'rollupOptions'> | undefined): boolean;
/** Logs a message when the `debug` option is enabled. */
export declare function logDebug(debug: boolean | undefined, message: string): void;
export {};
//# sourceMappingURL=nitroSourceMaps.d.ts.map