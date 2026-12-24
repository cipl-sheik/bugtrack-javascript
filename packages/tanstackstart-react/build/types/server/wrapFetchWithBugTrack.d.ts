export type ServerEntry = {
    fetch: (request: Request, opts?: any) => Promise<Response> | Response;
};
/**
 * This function can be used to wrap the server entry request handler to add tracing to server-side functionality.
 * You must explicitly define a server entry point in your application for this to work. This is done by passing the request handler to the `createServerEntry` function.
 * For more information about the server entry point, see the [TanStack Start documentation](https://tanstack.com/start/docs/server-entry).
 *
 * @example
 * ```ts
 * import { wrapFetchWithBugTrack } from '@bugtrack/tanstackstart-react';
 *
 * import handler, { createServerEntry } from '@tanstack/react-start/server-entry';
 * import type { ServerEntry } from '@tanstack/react-start/server-entry';
 *
 * const requestHandler: ServerEntry = wrapFetchWithBugTrack({
 *  fetch(request, opts) {
 *    return handler.fetch(request, opts);
 *  },
 * });
 *
 * export default serverEntry = createServerEntry(requestHandler);
 * ```
 *
 * @param serverEntry - request handler to wrap
 * @returns - wrapped request handler
 */
export declare function wrapFetchWithBugTrack(serverEntry: ServerEntry): ServerEntry;
//# sourceMappingURL=wrapFetchWithBugTrack.d.ts.map