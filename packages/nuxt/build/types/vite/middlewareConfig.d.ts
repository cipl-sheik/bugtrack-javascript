import type { Nitro } from 'nitropack/types';
/**
 * Adds a server import for the middleware instrumentation.
 */
export declare function addMiddlewareImports(): void;
/**
 * Adds middleware instrumentation to the Nitro build.
 *
 * @param nitro Nitro instance
 * @param isNitroV3 Whether the app builds with Nitro v3 (Nuxt 5)
 */
export declare function addMiddlewareInstrumentation(nitro: Nitro, isNitroV3: boolean): void;
//# sourceMappingURL=middlewareConfig.d.ts.map