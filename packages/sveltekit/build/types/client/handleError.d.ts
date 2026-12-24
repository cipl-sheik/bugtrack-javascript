import type { AnyErrorHandler, BugTrackHandleClientErrorInput } from '../common/handleErrorTypes';
/**
 * The default shape of the wrapped hook: structurally compatible with SvelteKit's
 * `HandleClientError` on every supported major.
 */
type BugTrackHandleClientError = (input: BugTrackHandleClientErrorInput) => void | App.Error;
/**
 * Wrapper for the SvelteKit error handler that sends the error to BugTrack.
 *
 * @param handleError The original SvelteKit error handler.
 */
export declare function handleErrorWithBugTrack<T extends AnyErrorHandler = BugTrackHandleClientError>(handleError?: T): T;
export {};
//# sourceMappingURL=handleError.d.ts.map