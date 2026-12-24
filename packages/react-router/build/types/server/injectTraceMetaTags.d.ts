/**
 * Injects BugTrack trace meta tags into the HTML response by transforming the ReadableStream.
 * This enables distributed tracing by adding trace context to the HTML document head.
 * @param body - ReadableStream containing the HTML response body to modify
 * @returns A new ReadableStream with BugTrack trace meta tags injected into the head section
 */
export declare function injectTraceMetaTags(body: ReadableStream): ReadableStream;
//# sourceMappingURL=injectTraceMetaTags.d.ts.map