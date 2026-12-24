/**
 * The hint for a build, where no BugTrack client runs: a build is often the only thing an agent runs
 * on a framework app. Reads the BugTrack config files of the app in `cwd`, or in the folder the
 * build command names, with the parser the build plugins use.
 */
export declare function showCodingAgentBuildHint(cwd: string): Promise<void>;
//# sourceMappingURL=agentBuildHint.d.ts.map