import type { AnyErrorHandler, BugTrackHandleServerErrorInput } from '../common/handleErrorTypes';
/**
 * The default shape of the wrapped hook: structurally compatible with SvelteKit's
 * `HandleServerError` on every supported major.
 */
type BugTrackHandleServerError = (input: BugTrackHandleServerErrorInput) => Promise<void | App.Error>;
/**
 * Wrapper for the SvelteKit error handler that sends the error to BugTrack.
 *
 * @param handleError The original SvelteKit error handler.
 */
export declare function handleErrorWithBugTrack<T extends AnyErrorHandler = BugTrackHandleServerError>(handleError?: T): T;
export {};
//# sourceMappingURL=handleError.d.ts.map