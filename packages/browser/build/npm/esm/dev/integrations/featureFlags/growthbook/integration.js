import { growthbookIntegration as growthbookIntegration$1 } from "@bugtrack/core";
// src/integrations/featureFlags/growthbook/integration.ts
/**
* BugTrack integration for capturing feature flag evaluations from GrowthBook.
*
* See the feature flag documentation: https://develop.bugtrack.dev/sdk/expected-features/#feature-flags
*
* @example
* ```
* import { GrowthBook } from '@growthbook/growthbook';
* import * as BugTrack from '@bugtrack/browser';
*
* BugTrack.init({
*   dsn: '___PUBLIC_DSN___',
*   integrations: [BugTrack.growthbookIntegration({ growthbookClass: GrowthBook })],
* });
*
* const gb = new GrowthBook();
* gb.isOn('my-feature');
* BugTrack.captureException(new Error('something went wrong'));
* ```
*/
const growthbookIntegration = (({ growthbookClass }) => growthbookIntegration$1({ growthbookClass }));
export { growthbookIntegration };

//# sourceMappingURL=integration.js.map