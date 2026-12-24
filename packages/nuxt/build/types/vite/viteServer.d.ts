import type { Nuxt } from '@nuxt/schema';
import type { BugTrackNuxtModuleOptions } from '../common/types';
/**
 * Sets up the server SDK on the Vite server (`server.builder: 'vite'`), which runs no Nitro. The
 * `ssr` build imports the BugTrack server config and the meta tag hook at the top of the server entry,
 * orchestrion instruments the dependencies in that build, and an app plugin captures render errors.
 */
export declare function setupViteServer(nuxt: Nuxt, serverConfigFile: string, moduleOptions: BugTrackNuxtModuleOptions): void;
//# sourceMappingURL=viteServer.d.ts.map