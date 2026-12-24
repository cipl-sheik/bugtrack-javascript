import type { BugTrackOptions } from './types';
/**
 * Creates a snippet that imports a BugTrack.init file.
 */
export declare function buildSdkInitFileImportSnippet(filePath: string): string;
/**
 * Creates a snippet that initializes BugTrack on the client by choosing
 * default options.
 */
export declare function buildClientSnippet(options: BugTrackOptions, releaseFromGlobal?: boolean): string;
/**
 * Creates a snippet that initializes BugTrack on the server by choosing
 * default options.
 */
export declare function buildServerSnippet(options: BugTrackOptions): string;
//# sourceMappingURL=snippets.d.ts.map