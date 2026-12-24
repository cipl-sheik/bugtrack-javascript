import type { NodeClient, NodeOptions } from '@bugtrack/node';
export { default } from './index.server';
export * from './index.server';
/** Inits the BugTrack Astro SDK on Bun, with the integrations of `@bugtrack/bun` for what Bun does differently. */
export declare function init(options: NodeOptions): NodeClient | undefined;
//# sourceMappingURL=index.bun.d.ts.map