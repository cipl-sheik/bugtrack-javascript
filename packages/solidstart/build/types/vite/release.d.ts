import { type BuildTimeOptionsBase } from '@bugtrack/core';
/**
 * The release that the server hands to the browser SDK through the page, instead of the build plugin writing it into
 * the client chunks, where it would change their content hashes on every release.
 *
 * `undefined` when the build plugin would not inject a release either.
 */
export declare function getRuntimeRelease(options: Pick<BuildTimeOptionsBase, 'release' | 'sourcemaps'>): string | undefined;
/** Resolves a Nitro runtime file that ships in `build/{esm,cjs}/nitro`. */
export declare function getNitroRuntimeFilePath(fileName: string): string;
//# sourceMappingURL=release.d.ts.map