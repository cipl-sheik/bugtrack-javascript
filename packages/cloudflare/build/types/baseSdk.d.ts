import type { Integration } from '@bugtrack/core';
import type { CloudflareOptions } from './client';
import { CloudflareClient } from './client';
/**
 * Get the default integrations for the Cloudflare SDK.
 * These also work on Workers-compatible runtimes without the `nodejs_compat` compatibility flag.
 */
export declare function getDefaultIntegrations(options: CloudflareOptions): Integration[];
/**
 * Initializes the Cloudflare SDK without setting up an OpenTelemetry tracer provider.
 *
 * Kept separate from `sdk.ts` so `@bugtrack/cloudflare/request` can load without Node.js-only
 * dependencies on runtimes such as Shopify Oxygen.
 *
 * The client is cached and reused across invocations within the same isolate,
 * unless `cacheClient: false` is passed. This avoids the
 * per-invocation cost of constructing a new client, and it is what makes
 * Durable Object telemetry reliable: a per-invocation client is disposed at
 * the end of the handler, and in a Durable Object there is no `waitUntil`
 * boundary that reliably extends execution, so spans/events that end after
 * disposal would otherwise be lost.
 */
export declare function initBaseSdk(options: CloudflareOptions): CloudflareClient | undefined;
//# sourceMappingURL=baseSdk.d.ts.map