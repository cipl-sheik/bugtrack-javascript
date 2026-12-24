/**
 * Injects `getTags()` before the first `</head>` of a string stream. Text that could be
 * the start of a `</head>` split across chunks is held back until the next push.
 */
export declare function createHeadTagInjector(getTags: () => string): {
    push(text: string): string;
    flush(): string;
};
/**
 * Injects `tags` before the first `</head>` of an HTML `ReadableStream`.
 */
export declare function injectIntoHead(body: ReadableStream, tags: string): ReadableStream;
//# sourceMappingURL=headTagInjector.d.ts.map