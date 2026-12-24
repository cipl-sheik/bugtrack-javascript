import type { Plugin } from 'vite';
import type { ResolvedKitConfig } from './kitConfig';
/**
 * Hands the app's `paths.base` to the client and server SDKs so `tunnel: true` works under a base path without
 * the user repeating it. It's imported first in the hooks files, so it's set before any `init` they import.
 */
export declare function makeTunnelBasePathPlugin(getKitConfig: () => Promise<ResolvedKitConfig>): Plugin;
//# sourceMappingURL=tunnelBasePath.d.ts.map