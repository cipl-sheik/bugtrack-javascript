import type { EventDropReason } from '../types/clientreport';
import type { BugTrackSpanArguments, Span, SpanAttributes, SpanAttributeValue, SpanContextData, SpanTimeInput } from '../types/span';
import type { SpanStatus } from '../types/spanStatus';
interface BugTrackNonRecordingSpanArguments extends BugTrackSpanArguments {
    dropReason?: EventDropReason;
}
/**
 * A BugTrack Span that is non-recording, meaning it will not be sent to BugTrack.
 */
export declare class BugTrackNonRecordingSpan implements Span {
    private _traceId;
    private _spanId;
    /**
     * Reason why this span was dropped, if applicable ('ignored' or 'sample_rate').
     * Used to propagate the correct client report outcome to descendant spans
     * when span streaming is enabled.
     */
    dropReason?: EventDropReason;
    constructor(spanContext?: BugTrackNonRecordingSpanArguments);
    /** @inheritdoc */
    spanContext(): SpanContextData;
    /** @inheritdoc */
    end(_timestamp?: SpanTimeInput): void;
    /** @inheritdoc */
    setAttribute(_key: string, _value: SpanAttributeValue | undefined): this;
    /** @inheritdoc */
    setAttributes(_values: SpanAttributes): this;
    /** @inheritdoc */
    setStatus(_status: SpanStatus): this;
    /** @inheritdoc */
    updateName(_name: string): this;
    /** @inheritdoc */
    isRecording(): boolean;
    /** @inheritdoc */
    addEvent(_name: string, _attributesOrStartTime?: SpanAttributes | SpanTimeInput, _startTime?: SpanTimeInput): this;
    /** @inheritDoc */
    addLink(_link: unknown): this;
    /** @inheritDoc */
    addLinks(_links: unknown[]): this;
    /**
     * This should generally not be used,
     * but we need it for being compliant with the OTEL Span interface.
     *
     * @hidden
     * @internal
     */
    recordException(_exception: unknown, _time?: SpanTimeInput | undefined): void;
}
/**
 * Whether the given span is a {@link BugTrackNonRecordingSpan}.
 */
export declare function spanIsNonRecordingSpan(span: Span | undefined): span is BugTrackNonRecordingSpan;
export {};
//# sourceMappingURL=bugtrackNonRecordingSpan.d.ts.map