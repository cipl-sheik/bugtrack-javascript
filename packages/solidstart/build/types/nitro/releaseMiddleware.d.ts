/**
 * Hands the release to the browser SDK through a `<meta>` tag in each page on SolidStart 2 (Nitro v3), so it stays
 * out of the content-hashed client chunks. `bugtrackSolidStart` registers it as a Nitro middleware and defines the
 * release for the server environments.
 */
export default function bugtrackReleaseMiddleware(_event: unknown, next: () => unknown): Promise<unknown>;
//# sourceMappingURL=releaseMiddleware.d.ts.map