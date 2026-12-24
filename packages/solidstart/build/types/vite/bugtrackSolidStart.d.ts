import { type BuildTimeOptionsBase } from '@bugtrack/core';
import type { Plugin } from 'vite';
/**
 * Build-time options for the BugTrack SolidStart SDK on SolidStart 2.
 */
export type BugTrackSolidStartOptions = BuildTimeOptionsBase;
/**
 * Vite plugins for the BugTrack SolidStart SDK. Requires SolidStart 2.
 *
 * On SolidStart 1, use `withBugTrack` in `app.config.ts` instead.
 *
 * @example
 * ```typescript
 * // vite.config.ts
 * import { bugtrackSolidStart } from '@bugtrack/solidstart/vite';
 * import { solidStart } from '@solidjs/start/config';
 * import { nitro } from 'nitro/vite';
 * import { defineConfig } from 'vite';
 *
 * export default defineConfig({
 *   plugins: [
 *     solidStart(),
 *     bugtrackSolidStart({
 *       org: 'your-org',
 *       project: 'your-project',
 *     }),
 *     nitro(),
 *   ],
 * });
 * ```
 *
 * @param options - Options to configure the BugTrack Vite plugins
 * @returns An array of Vite plugins
 */
export declare function bugtrackSolidStart(options?: BugTrackSolidStartOptions): Plugin[];
//# sourceMappingURL=bugtrackSolidStart.d.ts.map