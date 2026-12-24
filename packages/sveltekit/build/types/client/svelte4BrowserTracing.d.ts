import type { Client } from '@bugtrack/core';
/**
 * SvelteKit 2 / Svelte 4 browser tracing (`$app/stores`). Selected at build time, so it's only
 * bundled on Kit 2 (where `$app/state` may not exist).
 * @internal
 */
export declare function instrumentSvelteKitTracing(client: Client, options: {
    instrumentPageLoad?: boolean;
    instrumentNavigation?: boolean;
}): void;
//# sourceMappingURL=svelte4BrowserTracing.d.ts.map