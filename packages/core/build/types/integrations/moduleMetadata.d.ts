/**
 * Adds module metadata to stack frames.
 *
 * Metadata can be injected by the BugTrack bundler plugins using the `moduleMetadata` config option.
 *
 * When this integration is added, the metadata passed to the bundler plugin is added to the stack frames of all events
 * under the `module_metadata` property. This can be used to help in tagging or routing of events from different teams
 * or sources
 */
export declare const moduleMetadataIntegration: () => import("..").Integration & {
    name: "ModuleMetadata";
};
//# sourceMappingURL=moduleMetadata.d.ts.map