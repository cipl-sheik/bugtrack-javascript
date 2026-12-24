import type { Transport } from '@bugtrack/core';
import type { WINDOW } from '../helpers';
import type { BrowserTransportOptions } from './types';
/**
 * Creates a Transport that uses the Fetch API to send events to BugTrack.
 */
export declare function makeFetchTransport(options: BrowserTransportOptions, nativeFetch?: typeof WINDOW.fetch): Transport;
//# sourceMappingURL=fetch.d.ts.map