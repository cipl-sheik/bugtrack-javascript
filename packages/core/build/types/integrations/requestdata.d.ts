type RequestDataIncludeOptions = {
    cookies?: boolean;
    data?: boolean;
    headers?: boolean;
    ip?: boolean;
    query_string?: boolean;
    url?: boolean;
};
type RequestDataIntegrationOptions = {
    /**
     * Defines what request data should be collected.
     *
     * @deprecated Use `dataCollection` from the `init()` options instead. Check the docs for more info: https://docs.bugtrack.io/platforms/javascript/configuration/options/#dataCollection
     */
    include?: RequestDataIncludeOptions;
};
/**
 * Adds data about the incoming request, such as the URL, method, headers and query string, to events. What's sent
 * depends on `dataCollection`.
 */
export declare const requestDataIntegration: (options?: RequestDataIntegrationOptions | undefined) => import("..").Integration & {
    name: "RequestData";
};
export {};
//# sourceMappingURL=requestdata.d.ts.map