import type { BugTrackTanstackStartOptions } from './bugtrackTanstackStart';
/**
 * The release the SDK delivers at runtime instead of the bundler plugin injecting it into the startup chunks, whose
 * content hashes would change with every release. Undefined when `release.inject` is `false` or there is no release.
 */
export declare function getRuntimeRelease(options: BugTrackTanstackStartOptions): string | undefined;
/** Sets the release where the server SDK reads it on `init`, the same way the bundler plugin does. */
export declare function getServerReleaseCode(release: string): string;
//# sourceMappingURL=release.d.ts.map