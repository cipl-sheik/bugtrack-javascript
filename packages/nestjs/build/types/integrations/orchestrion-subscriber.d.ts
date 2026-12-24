/**
 * Subscribe to the diagnostics_channels the orchestrion code transform
 * injects into `@nestjs/*` modules.
 *
 * Opens the same spans as the OTel `Nest` instrumentation, only with
 * different origin.
 *
 * Called from `nestIntegration`'s `setupOnce` when orchestrion is active.
 */
export declare function subscribeToNestChannels(): void;
//# sourceMappingURL=orchestrion-subscriber.d.ts.map