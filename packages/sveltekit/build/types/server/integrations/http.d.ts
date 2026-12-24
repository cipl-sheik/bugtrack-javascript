import { httpIntegration as originalHttpIntegration } from '@bugtrack/node';
type HttpOptions = Parameters<typeof originalHttpIntegration>[0];
declare const _httpIntegration: (options?: HttpOptions) => import("@bugtrack/core").Integration & {
    name: "Http";
};
/**
 * Traces outgoing HTTP requests and records breadcrumbs for them.
 */
export declare const httpIntegration: typeof _httpIntegration;
export {};
//# sourceMappingURL=http.d.ts.map