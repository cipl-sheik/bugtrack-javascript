import type { Nuxt } from '@nuxt/schema';
import { type ServerApi } from './utils';
/**
 * Configures Nitro to bundle and transform dependencies that publish tracing
 * events through diagnostics channels.
 *
 * `hasServerConfig` reflects whether a `bugtrack.server.config` file was found. On Node the SDK is
 * initialized from that file, so orchestrion only makes sense when it exists. On Cloudflare the SDK
 * is initialized through `withBugTrack` or `bugtrackCloudflareNitroPlugin` instead (no server config file), so the
 * transform must still run there, detected via the Nitro preset.
 */
export declare function setupOrchestrion(nuxt: Nuxt, serverApi: ServerApi, hasServerConfig: boolean, buildTimeInstrumentation?: boolean): void;
//# sourceMappingURL=orchestrion.d.ts.map