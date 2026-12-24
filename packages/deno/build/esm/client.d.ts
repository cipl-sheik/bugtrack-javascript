import { ServerRuntimeClient } from '@bugtrack/core/server';
import type { DenoClientOptions } from './types';
/**
 * The BugTrack Deno SDK Client.
 *
 * @see DenoClientOptions for documentation on configuration options.
 * @see BugTrackClient for usage documentation.
 */
export declare class DenoClient extends ServerRuntimeClient<DenoClientOptions> {
    private _onExitFlushListener;
    private _clientReportInterval;
    /**
     * Creates a new Deno SDK instance.
     * @param options Configuration options for this SDK.
     */
    constructor(options: DenoClientOptions);
    /** @inheritDoc */
    init(): void;
    /** @inheritDoc */
    close(timeout?: number | undefined): PromiseLike<boolean>;
    /**
     * Starts sending client reports on an interval. The exit listener and `flush()` send them too.
     *
     * `BugTrack.init()` calls this; a directly constructed client must call it itself. It is not in the
     * constructor, so that creating many clients does not leak intervals. Call `close()` on a client
     * that is no longer used.
     */
    startClientReportTracking(): void;
}
