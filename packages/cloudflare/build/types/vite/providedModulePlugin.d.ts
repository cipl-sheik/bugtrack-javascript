import MagicString from 'magic-string';
/**
 * The slice of the Rollup plugin context the probe needs. Declared here rather than imported so
 * this file carries no Rollup or Vite type dependency.
 */
interface ResolveContext {
    resolve(source: string, importer?: string, options?: {
        skipSelf?: boolean;
    }): Promise<{
        id: string;
        external?: boolean | string;
    } | null>;
    warn(message: string): void;
}
/** The plugin shape `bugtrackCloudflareVitePlugin` composes. */
export interface ProvidedModulePlugin {
    name: string;
    applyToEnvironment(environment: {
        config: {
            consumer: string;
        };
    }): boolean;
    configResolved(config: {
        root: string;
    }): void;
    buildStart(this: ResolveContext): Promise<void>;
    transform(code: string, id: string): {
        code: string;
        map: ReturnType<MagicString['generateMap']>;
    } | undefined;
}
export interface ProvidedModulePluginOptions {
    /** Vite plugin name, e.g. `bugtrack-cloudflare-mastra-observability-provider`. */
    name: string;
    /** Bare specifier of the package to provide, e.g. `@mastra/observability`. */
    moduleName: string;
    /** Namespace binding the injected import uses, e.g. `__BUGTRACK_MASTRA_OBSERVABILITY__`. */
    identifier: string;
    /** Basename of the `@bugtrack/server-utils` integration module to inject into, e.g. `mastra`. */
    integrationModule: string;
}
/**
 * Build the matcher for one `@bugtrack/server-utils` integration module.
 *
 * Plain `endsWith`, not a `RegExp`: nothing here needs pattern matching, and building one from
 * a caller-supplied string would need escaping, which is the only reason this file would have to
 * import from `@bugtrack/core`. A build-time plugin should not drag the SDK into the build.
 */
export declare function createIntegrationModuleMatcher(integrationModule: string): (id: string) => boolean;
/**
 * Build a Vite plugin that hands a package to one of BugTrack's integration modules in a bundled
 * worker, which has no `node_modules` to resolve it from. For Mastra, this prepends roughly the
 * following to `@bugtrack/server-utils/build/esm/integrations/mastra.js`:
 *
 * ```js
 * import * as __BUGTRACK_MASTRA_OBSERVABILITY__ from '@mastra/observability';
 * globalThis.__BUGTRACK_ORCHESTRION__.providedModules['@mastra/observability'] = __BUGTRACK_MASTRA_OBSERVABILITY__; // as a getter
 * ```
 *
 * Only for packages the app doesn't import itself: this import is what brings them into the bundle.
 * A package the app loads anyway publishes itself instead (`selfProvidedModules`), which adds no
 * edge to BugTrack's module and so can't close a cycle.
 */
export declare function createProvidedModulePlugin(options: ProvidedModulePluginOptions): ProvidedModulePlugin;
export {};
//# sourceMappingURL=providedModulePlugin.d.ts.map