import type { NodeClient, NodeOptions } from '@bugtrack/node';
export { default } from './index.server';
export * from './index.server';
/** Inits the BugTrack Astro SDK on Deno, with the integrations of `@bugtrack/deno` for what Deno does differently. */
export declare function init(options: NodeOptions): NodeClient | undefined;
//# sourceMappingURL=index.deno.d.ts.map