import type { Plugin } from 'vite';
import type { ResolvedKitConfig } from './kitConfig';
export type AutoInstrumentSelection = {
    /**
     * If this flag is `true`, the BugTrack plugins will automatically instrument the `load` function of
     * your universal `load` functions declared in your `+page.(js|ts)` and `+layout.(js|ts)` files.
     *
     * @default true
     */
    load: boolean;
    /**
     * If this flag is `true`, the BugTrack plugins will automatically instrument the `load` function of
     * your server-only `load` functions declared in your `+page.server.(js|ts)`
     * and `+layout.server.(js|ts)` files.
     *
     * @default true
     */
    serverLoad: boolean;
};
type AutoInstrumentPluginOptions = AutoInstrumentSelection & {
    debug: boolean;
    getKitConfig: () => Promise<ResolvedKitConfig>;
};
/**
 * Creates a Vite plugin that automatically instruments the parts of the app
 * specified in @param options. This includes
 *
 * - universal `load` functions from `+page.(js|ts)` and `+layout.(js|ts)` files
 * - server-only `load` functions from `+page.server.(js|ts)` and `+layout.server.(js|ts)` files
 *
 * @returns the plugin, or `undefined` when nothing is to be instrumented
 */
export declare function makeAutoInstrumentationPlugin(options: AutoInstrumentPluginOptions): Plugin | undefined;
export {};
//# sourceMappingURL=autoInstrument.d.ts.map