import type { Plugin } from 'vite';
/** The parts of the Nitro instance that this plugin uses. */
type Nitro = {
    options: {
        dev: boolean;
        node: boolean;
        preset: string;
        rootDir: string;
        plugins: string[];
        virtual: Record<string, string>;
    };
};
/** Finds `instrument.server.{ts,mts,js,mjs}` in the project root or in `src/`. */
export declare function findServerInstrumentationFile(root: string): string | undefined;
/**
 * Bundles the server instrumentation file into the Nitro build and loads it from a Nitro plugin, which runs when the
 * server starts. Nitro only imports the server entry in the first request, which is too late to trace that request.
 */
export declare function makeServerInstrumentationPlugin({ debug, release }: {
    debug?: boolean;
    release?: string;
}): Plugin & {
    nitro: {
        name: string;
        setup: (nitro: Nitro) => void;
    };
};
export {};
//# sourceMappingURL=serverInstrumentation.d.ts.map