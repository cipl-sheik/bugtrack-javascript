import type { DurableObjectState, ExportedHandler } from '@cloudflare/workers-types';
import type { CloudflareOptions } from '@bugtrack/cloudflare';
type OptionsCallback = (env: unknown) => CloudflareOptions;
type NitroDurableObjectClass = new (state: DurableObjectState, env: unknown) => object;
/**
 * Wraps the default export of the Nitro Worker entry with `withBugTrack`. Each handler runs with the `env` that
 * `withBugTrack` instruments as the `env` of `cloudflare:workers`, so db0 of Nitro 3 reads instrumented D1 bindings.
 * `buildAssetsPath` is `app.baseURL` + `app.buildAssetsDir`, the path of the build output that the SDK ignores.
 */
export declare function wrapNitroCloudflareEntryWithBugTrack<Handler extends ExportedHandler>(optionsCallback: OptionsCallback, handler: Handler, buildAssetsPath?: string): Handler;
/**
 * Wraps the Durable Object class of the Nitro Worker entry with `instrumentDurableObjectWithBugTrack`. Each method runs
 * with the instrumented `this.env` as the `env` of `cloudflare:workers`.
 */
export declare function wrapNitroDurableObjectWithBugTrack(optionsCallback: OptionsCallback, NitroDurableObject: NitroDurableObjectClass): NitroDurableObjectClass;
export {};
//# sourceMappingURL=wrapCloudflareEntry.d.ts.map