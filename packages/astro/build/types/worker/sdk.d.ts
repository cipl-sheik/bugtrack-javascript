import type { CloudflareClient, CloudflareOptions } from '@bugtrack/cloudflare';
/**
 * Sets where `init` reads the Worker's bindings from. Only the `workerd` entry can import them.
 */
export declare function setBindingsGetter(getter: (() => unknown) | undefined): void;
/**
 * Initializes the BugTrack Astro SDK on Cloudflare Workers and Pages.
 */
export declare function init(options: CloudflareOptions): CloudflareClient | undefined;
//# sourceMappingURL=sdk.d.ts.map