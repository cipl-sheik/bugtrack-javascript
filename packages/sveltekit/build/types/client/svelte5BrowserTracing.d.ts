import type { Client } from '@bugtrack/core';
/**
 * SvelteKit 3 / Svelte 5 browser tracing (`$app/state` runes). Selected at build time, so it's only
 * bundled on Kit 3.
 * @internal
 */
export declare function instrumentSvelteKitTracing(client: Client, options: {
    instrumentPageLoad?: boolean;
    instrumentNavigation?: boolean;
}): void;
//# sourceMappingURL=svelte5BrowserTracing.d.ts.map