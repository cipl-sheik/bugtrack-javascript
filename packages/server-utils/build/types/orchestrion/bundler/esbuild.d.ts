import type { Plugin } from 'esbuild';
export type { Plugin as EsbuildPlugin } from 'esbuild';
import type { PluginOptions } from './options';
/**
 * esbuild plugin that runs the orchestrion code transform on the bundled output.
 *
 * Use when bundling a Node app with esbuild. For unbundled Node processes use the
 * runtime hook instead (`node --import @bugtrack/node/orchestrion app.js`).
 *
 * Instrumented packages marked as `external` never pass through the code
 * transform, so a build warning is emitted for them.
 *
 * @example
 * ```ts
 * // build.mjs
 * import { bugtrackOrchestrionPlugin } from '@bugtrack/server-utils/orchestrion/esbuild';
 * await esbuild.build({ plugins: [bugtrackOrchestrionPlugin()] });
 * ```
 */
export declare function bugtrackOrchestrionPlugin(options?: PluginOptions): Plugin;
//# sourceMappingURL=esbuild.d.ts.map