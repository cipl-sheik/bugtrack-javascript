import type { Client } from '@bugtrack/core';
/**
 * Starts a pageload that is still waiting for its trace meta tag with a fresh trace. Called when a
 * navigation starts, before the navigation span is created, so the navigation ends the pageload like
 * any pageload it interrupts, and the pageload is still recorded.
 */
export declare function settlePendingPageloadWait(): void;
/** Instruments the Next.js app router for pageloads. */
export declare function appRouterInstrumentPageLoad(client: Client): void;
//# sourceMappingURL=appRouterPageloadInstrumentation.d.ts.map