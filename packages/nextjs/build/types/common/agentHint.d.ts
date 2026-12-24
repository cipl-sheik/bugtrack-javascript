/** The first answer that `find` has for a folder, from `from` up. */
export declare function findUp<T>(from: string, find: (dir: string) => T | undefined): T | undefined;
/** Whether a setting is on, or undefined when the BugTrack config files don't tell us. */
type Setting = boolean | undefined;
/**
 * The line for a coding agent that is setting up BugTrack in the app in `appDir`, if there is one to show.
 */
export declare function codingAgentHint(appDir: string, tracingOn: Setting, logsOn: Setting, hasDsn?: boolean): string | undefined;
/** The same as `codingAgentHint()`, without a blocking git call. */
export declare function codingAgentHintAsync(appDir: string, tracingOn: boolean, logsOn: boolean, hasDsn?: boolean): Promise<string | undefined>;
/** Print the hint, if there is one. */
export declare function writeHint(hint: string | undefined): void;
/** Whether this process is the one to show a hint. */
export declare function mayShowHint(): boolean;
/** Keep the child processes of this one from showing the hint too. */
export declare function ownHint(): void;
/** Runs `action`. The hint must never break the app or the build. */
export declare function safely(action: () => void): void;
export {};
//# sourceMappingURL=agentHint.d.ts.map