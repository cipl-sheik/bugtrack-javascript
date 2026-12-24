import type { Client } from '@bugtrack/core';
import type { BrowserOptions } from '@bugtrack/react';
export * from '@bugtrack/react';
export * from '../common';
export { captureUnderscoreErrorException } from '../common/pages-router-instrumentation/_error';
export { browserTracingIntegration } from './browserTracingIntegration';
export { captureRouterTransitionStart } from './routing/appRouterRoutingInstrumentation';
/** Inits the BugTrack NextJS SDK on the browser with the React SDK. */
export declare function init(userOptions: BrowserOptions): Client | undefined;
//# sourceMappingURL=index.d.ts.map