import type { HttpError, Redirect } from '@sveltejs/kit';
export type BugTrackWrappedFlag = {
    /**
     * If this flag is set, we know that the load event was already wrapped once
     * and we shouldn't wrap it again.
     */
    __bugtrack_wrapped__?: true;
};
interface EventLike {
    route?: {
        id?: string | null;
    };
    url: URL;
    untrack<T>(fn: () => T): T;
}
/**
 * Get route.id from a load event without triggering SvelteKit's route proxy
 * (which would cause unwanted invalidations). Uses `untrack` when available (SvelteKit 2+),
 * otherwise falls back to getOwnPropertyDescriptor for SvelteKit 1.x.
 */
export declare function getRouteId(event: EventLike): string | void;
/**
 * Get url.pathname from a load event without making the load depend on the URL.
 * Without `untrack`, calls the native getter to skip SvelteKit's tracking getter on `event.url`.
 */
export declare function getPathname(event: EventLike): string;
/**
 * Determines if a thrown "error" is a Redirect object which SvelteKit users can throw to redirect to another route
 * see: https://kit.svelte.dev/docs/modules#sveltejs-kit-redirect
 * @param error the potential redirect error
 */
export declare function isRedirect(error: unknown): error is Redirect;
/**
 * Determines if a thrown "error" is a HttpError
 */
export declare function isHttpError(err: unknown): err is HttpError;
export {};
//# sourceMappingURL=utils.d.ts.map