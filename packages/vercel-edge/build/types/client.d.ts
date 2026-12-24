import { ServerRuntimeClient } from '@bugtrack/core/server';
import type { VercelEdgeClientOptions } from './types';
import { type BugTrackTracerProvider } from '@bugtrack/opentelemetry';
/**
 * The BugTrack Vercel Edge Runtime SDK Client.
 *
 * @see VercelEdgeClientOptions for documentation on configuration options.
 * @see ServerRuntimeClient for usage documentation.
 */
export declare class VercelEdgeClient extends ServerRuntimeClient<VercelEdgeClientOptions> {
    traceProvider: BugTrackTracerProvider | undefined;
    /**
     * Creates a new Vercel Edge Runtime SDK instance.
     * @param options Configuration options for this SDK.
     */
    constructor(options: VercelEdgeClientOptions);
    flush(timeout?: number): Promise<boolean>;
}
//# sourceMappingURL=client.d.ts.map