import type { BaseTransportOptions, Transport, TransportMakeRequestResponse, TransportRequestExecutor } from '../types/transport';
import { type PromiseBuffer } from '../utils/promisebuffer';
export declare const DEFAULT_TRANSPORT_BUFFER_SIZE = 64;
/**
 * Creates an instance of a BugTrack `Transport`
 *
 * @param options
 * @param makeRequest
 */
export declare function createTransport(options: BaseTransportOptions, makeRequest: TransportRequestExecutor, buffer?: PromiseBuffer<TransportMakeRequestResponse>): Transport;
//# sourceMappingURL=base.d.ts.map