type SpotlightConnectionOptions = {
    /**
     * Set this if the Spotlight Sidecar is not running on localhost:8969.
     * By default, the URL is set to http://localhost:8969/stream
     */
    sidecarUrl?: string;
};
export declare const INTEGRATION_NAME: 'Spotlight';
/**
 * Use this integration to send errors and transactions to Spotlight.
 *
 * Learn more about spotlight at https://spotlightjs.com
 *
 * Important: This integration is intended for local development only.
 * Each forwarded envelope counts as a Worker subrequest (50 free / 1000 paid
 * per invocation), so it should not be enabled in production.
 */
export declare const spotlightIntegration: (options?: Partial<SpotlightConnectionOptions> | undefined) => import("@bugtrack/core").Integration & {
    name: "Spotlight";
};
export {};
//# sourceMappingURL=spotlight.d.ts.map