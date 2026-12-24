export type Ctx = Record<string, unknown>;
export interface PublishableTracingChannel {
    start: {
        publish(ctx: Ctx): void;
    };
    end: {
        publish(ctx: Ctx): void;
    };
    error: {
        publish(ctx: Ctx): void;
    };
}
export interface DeferredChannelEvent {
    channel: PublishableTracingChannel;
    ctx: Ctx;
    hadError: boolean;
}
export declare function getDeferredEvents(): DeferredChannelEvent[];
//# sourceMappingURL=orchestrion-deferred-queue.d.ts.map