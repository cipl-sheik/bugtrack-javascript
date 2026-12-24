import * as http from 'node:http';
import { type DsnComponents } from '@bugtrack/core';
/**
 * The Extension API Client.
 */
export declare class AwsLambdaExtension {
    private readonly _baseUrl;
    private _extensionId;
    constructor();
    /**
     * Register this extension as an external extension with AWS.
     */
    register(): Promise<void>;
    /**
     * Advances the extension to the next event.
     */
    next(): Promise<void>;
    /**
     * Reports an error to the extension API.
     * @param phase The phase of the extension.
     * @param err The error to report.
     */
    error(phase: 'init' | 'exit', err: Error): Promise<never>;
    /**
     * Starts the BugTrack tunnel.
     */
    startBugTrackTunnel(port?: number): http.Server;
}
/**
 * DSN components allowed for the Lambda extension `/envelope` tunnel, derived from `BUGTRACK_DSN`.
 *
 * Exported only for testing purposes.
 */
export declare function getBugTrackDSNFromEnv(): DsnComponents | undefined;
//# sourceMappingURL=aws-lambda-extension.d.ts.map