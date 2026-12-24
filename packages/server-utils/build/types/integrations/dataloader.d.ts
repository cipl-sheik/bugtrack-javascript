/**
 * Adds tracing for loads and batches of DataLoader (`dataloader` >=2 <3). Requires the BugTrack runtime hook (`--import`)
 * or a BugTrack bundler plugin.
 */
export declare const dataloaderIntegration: () => import("@bugtrack/core").Integration & {
    name: "Dataloader";
};
//# sourceMappingURL=dataloader.d.ts.map