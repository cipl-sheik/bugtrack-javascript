import type { FlueOptions } from '../ai/flue';
/**
 * Adds tracing for the turns and tool calls of Flue agents (`@flue/runtime` >=2 <3) in Cloudflare Workers built with
 * `@bugtrack/cloudflare/vite`.
 *
 * Everywhere else this integration does nothing. Instead, call `instrument(BugTrack.createFlueInstrumentation())`, using
 * `instrument` from `@flue/runtime`.
 */
export declare const flueIntegration: (options?: FlueOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Flue";
};
//# sourceMappingURL=flue.d.ts.map