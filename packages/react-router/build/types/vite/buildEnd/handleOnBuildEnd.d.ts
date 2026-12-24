import type { Config } from '@react-router/dev/config';
type BuildEndHook = NonNullable<Config['buildEnd']>;
/**
 * A build end hook that handles BugTrack release creation and source map uploads.
 * It creates a new BugTrack release if configured, uploads source maps to BugTrack,
 * and optionally deletes the source map files after upload.
 */
export declare const bugtrackOnBuildEnd: BuildEndHook;
export {};
//# sourceMappingURL=handleOnBuildEnd.d.ts.map