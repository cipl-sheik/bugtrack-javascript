import type { Span } from '@bugtrack/core';
export declare const MAX_RUNTIME_MINUTES: number;
type VercelCronsOptions = {
    /**
     * Selects the span that starts the check-in, for frameworks where the first root span of a request is not always the
     * cron run (e.g. Next.js). The check-in always finishes with the root span.
     *
     * @default the first root span of the request
     */
    isRequestSpan?: (span: Span) => boolean;
};
/**
 * Sends Crons check-ins for the cron jobs of `vercel.json`, which Vercel runs as GET requests with a `vercel-cron`
 * user agent. The monitor slug is the path of the cron job, and its schedule is the monitor config.
 * The root span of the request gets the `faas.cron` and `faas.trigger` attributes.
 *
 * A check-in covers the whole request, so tracing must be enabled (any sample rate).
 * The SDK build plugin injects the cron jobs. Without them, this integration does nothing.
 */
export declare const vercelCronsIntegration: (options?: VercelCronsOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "VercelCrons";
};
export {};
//# sourceMappingURL=vercel-crons.d.ts.map