interface CaptureConsoleOptions {
    levels?: string[];
    /**
     * By default, BugTrack will mark captured console messages as handled.
     * Set this to `false` if you want to mark them as unhandled instead.
     *
     * @default true
     */
    handled?: boolean;
}
/**
 * Send Console API calls as BugTrack Events.
 */
export declare const captureConsoleIntegration: (options?: CaptureConsoleOptions | undefined) => import("..").Integration & {
    name: "CaptureConsole";
};
export {};
//# sourceMappingURL=captureconsole.d.ts.map