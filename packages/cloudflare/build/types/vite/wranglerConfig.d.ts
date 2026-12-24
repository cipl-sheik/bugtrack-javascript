/**
 * The slice of the Worker configuration the auto-instrument plugin cares
 * about, read from a wrangler config or from `cloudflare.config.ts`.
 */
export interface WorkerConfig {
    /**
     * The name of the deployed Worker, `<name>-<environment>` for a wrangler environment.
     */
    name?: string;
    /**
     * The `compatibility_date` that selects the workerd behavior of the Worker.
     */
    compatibilityDate?: string;
    /**
     * An absolute path when the Worker entry (`main` in a wrangler config, `entrypoint` in
     * `cloudflare.config.ts`) names a JS or TS file, otherwise the original value (a package
     * export or virtual module) for Vite to resolve.
     */
    main?: string;
    durableObjects: Array<{
        name: string;
        className: string;
    }>;
    workflows: Array<{
        name: string;
        className: string;
    }>;
    /**
     * Named `WorkerEntrypoint` exports of this worker that the config names: the ones this worker
     * binds to itself via a service binding, and the `worker` entries in the `exports` of
     * `cloudflare.config.ts`. A service binding to another worker names an export on a *different*
     * worker, which this build can't wrap.
     */
    workerEntrypoints: string[];
    /**
     * Bindings whose RPC receiver lives in this worker, so this build instruments it. Not deduped by
     * class, two bindings may point at the same class and both names have to be listed.
     */
    sameWorkerBindings: SameWorkerBinding[];
}
export interface ResolvedWorkerConfig {
    config: WorkerConfig;
    configPath: string;
    configDir: string;
}
export declare const ENTRY_FILE_REGEX: RegExp;
/** Stands in for a class name where a binding targets the module's default export. */
export declare const DEFAULT_EXPORT: unique symbol;
/** The name a binding or an export is known by, either an exported class name or the default export. */
export type ExportName = string | typeof DEFAULT_EXPORT;
export interface SameWorkerBinding {
    bindingName: string;
    className: ExportName;
}
/**
 * Locate and resolve the wrangler configuration via wrangler's own
 * `unstable_readConfig` — the API `@cloudflare/vite-plugin` uses.
 *
 * We only locate the file (probing `wrangler.json`, `.jsonc`, `.toml` inside
 * `root` with wrangler's own precedence, since it discovers from `cwd` rather
 * than an arbitrary root); wrangler then parses it and flattens the active
 * environment (honoring `CLOUDFLARE_ENV`). Durable Object and Workflow
 * bindings are the active environment's, matching what the deployed Worker
 * actually binds.
 *
 * Returns `undefined` when no config file is found or it can't be read/parsed
 * (the caller warns and disables auto-instrumentation rather than failing the
 * whole build).
 */
export declare function resolveWranglerConfig(root: string, explicitPath?: string): Promise<ResolvedWorkerConfig | undefined>;
//# sourceMappingURL=wranglerConfig.d.ts.map