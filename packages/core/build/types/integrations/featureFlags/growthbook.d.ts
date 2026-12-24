import type { IntegrationFn } from '../../types/integration';
interface GrowthBookLike {
    isOn(this: GrowthBookLike, featureKey: string, ...rest: unknown[]): boolean;
    getFeatureValue(this: GrowthBookLike, featureKey: string, defaultValue: unknown, ...rest: unknown[]): unknown;
}
export type GrowthBookClassLike = new (...args: any[]) => GrowthBookLike;
/**
 * BugTrack integration for capturing feature flag evaluations from GrowthBook.
 *
 * Only boolean results are captured at this time.
 *
 * @example
 * ```typescript
 * import { GrowthBook } from '@growthbook/growthbook';
 * import * as BugTrack from '@bugtrack/browser'; // or '@bugtrack/node'
 *
 * BugTrack.init({
 *   dsn: 'your-dsn',
 *   integrations: [
 *     BugTrack.growthbookIntegration({ growthbookClass: GrowthBook })
 *   ]
 * });
 * ```
 */
export declare const growthbookIntegration: IntegrationFn;
export {};
//# sourceMappingURL=growthbook.d.ts.map