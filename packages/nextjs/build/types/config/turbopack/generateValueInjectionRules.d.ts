import type { VercelCronsConfig } from '../../common/types';
import type { RouteManifest } from '../manifest/types';
import type { TurbopackMatcherWithRule } from '../types';
import type { TunnelRouteInjectedValues } from '../withBugTrackConfig/tunnel';
/**
 * Generate the value injection rules for client and server in turbopack config.
 */
export declare function generateValueInjectionRules({ routeManifest, nextJsVersion, tunnelRouteValues, vercelCronsConfig, releaseName, distDirName, basePath, deterministicPrerenders, }: {
    routeManifest?: RouteManifest;
    nextJsVersion?: string;
    tunnelRouteValues?: TunnelRouteInjectedValues;
    vercelCronsConfig?: VercelCronsConfig;
    releaseName?: string;
    distDirName?: string;
    basePath?: string;
    deterministicPrerenders?: boolean;
}): TurbopackMatcherWithRule[];
//# sourceMappingURL=generateValueInjectionRules.d.ts.map