import type { Plugin } from 'vite';
export type { Plugin as VitePlugin } from 'vite';
import type { PluginOptions } from './options';
/**
 * Vite plugin that runs the orchestrion code transform on the bundled output.
 *
 * Use when bundling a Node app with Vite (e.g. Vite SSR builds, Nuxt's Nitro
 * pipeline, SvelteKit). For unbundled Node processes use the runtime hook
 * instead (`node --import @bugtrack/node/orchestrion app.js`).
 *
 * @example
 * ```ts
 * // vite.config.ts
 * import { bugtrackOrchestrionPlugin } from '@bugtrack/server-utils/orchestrion/vite';
 * export default { plugins: [bugtrackOrchestrionPlugin()] };
 * ```
 */
export declare function bugtrackOrchestrionPlugin(options?: PluginOptions): Plugin;
//# sourceMappingURL=vite.d.ts.map