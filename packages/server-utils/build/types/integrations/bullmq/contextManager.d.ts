import type { ContextManager, BugTrackContext } from './types';
export declare class BugTrackBullMQContextManager implements ContextManager<BugTrackContext> {
    active(): BugTrackContext;
    with<A extends (...args: unknown[]) => unknown>(context: BugTrackContext, fn: A): ReturnType<A>;
    /**
     * Returns a context without a span. BullMQ 6.3.11+ runs the stalled jobs checker in it, so the
     * checker does not stay attached to the span that was active when the worker started.
     */
    root(): BugTrackContext;
    getMetadata(context: BugTrackContext): string;
    fromMetadata(activeContext: BugTrackContext, metadata: string): BugTrackContext;
}
//# sourceMappingURL=contextManager.d.ts.map