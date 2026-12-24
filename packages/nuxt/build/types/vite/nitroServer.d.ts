import type { Nuxt } from '@nuxt/schema';
import type { BugTrackNuxtModuleOptions } from '../common/types';
import { type ServerApi } from './utils';
type NitroModuleOptions = Omit<BugTrackNuxtModuleOptions, 'experimental_entrypointWrappedFunctions'> & Required<Pick<BugTrackNuxtModuleOptions, 'experimental_entrypointWrappedFunctions'>>;
/**
 * Sets up the server SDK on the Nitro side: the server config plugin, the server plugins, and the
 * middleware, storage and database instrumentation.
 *
 * Without a `serverConfigFile` (on Cloudflare, `withBugTrack` initializes the SDK), it sets up everything except the
 * server config.
 */
export declare function setupNitroServer(nuxt: Nuxt, serverApi: Exclude<ServerApi, 'nuxt'>, serverConfigFile: string | undefined, moduleOptions: NitroModuleOptions, hasCloudflareOptionsFile: boolean): void;
/**
 * Adds the plugin that sets the managed tunnel's base path. The Cloudflare setup has no server config file, so it skips
 * `setupNitroServer` and adds this on its own.
 */
export declare function addTunnelPlugin(serverApi: ServerApi): void;
export {};
//# sourceMappingURL=nitroServer.d.ts.map