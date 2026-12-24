import type { CloudflareOptions } from '../../client';
/**
 * Wraps the Cloudflare `env` object in a Proxy that detects binding types
 * on property access and returns instrumented versions.
 *
 * Currently detects:
 * - DurableObjectNamespace (via `idFromName` duck-typing)
 * - Service bindings / JSRPC proxies
 * - Queue producers (via `send` + `sendBatch` duck-typing)
 * - Workers KV namespaces (via `get` + `put` + `list` + `getWithMetadata` duck-typing)
 * - R2 Buckets (via `head` + `put` + `createMultipartUpload` duck-typing)
 * - Workers AI (via `run` + `gateway` + `toMarkdown` duck-typing)
 *
 * `ctx.exports` is wrapped the same way, as its entries are bindings to this Worker's own exports.
 *
 * @param env - The Cloudflare env object to instrument
 * @param options - Optional CloudflareOptions to control RPC and Queue trace propagation
 */
export declare function instrumentEnv<Env extends Record<string, unknown>>(env: Env, options?: CloudflareOptions): Env;
//# sourceMappingURL=instrumentEnv.d.ts.map