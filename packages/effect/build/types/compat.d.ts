import * as Context from 'effect/Context';
import * as Layer from 'effect/Layer';
import * as Logger from 'effect/Logger';
import type * as Tracer from 'effect/Tracer';
export declare const isEffectV4: boolean;
interface ContextExports {
    /** Effect v3 before 3.11 does not export it. */
    Reference: typeof Context.Reference;
    /** Only Effect v3 exports it. */
    GenericTag<Identifier, Service>(key: string): Context.Key<Identifier, Service>;
}
interface LayerExports {
    /** Effect v3's equivalent of Effect v4's Layer.effectDiscard. */
    scopedDiscard: typeof Layer.effectDiscard;
    /** Only Effect v3 exports it. */
    setTracer(tracer: Tracer.Tracer): Layer.Layer<never>;
}
interface LoggerExports {
    /** Only Effect v4 exports it. */
    layer: typeof Logger.layer;
    /** Only Effect v3 exports it. */
    add(logger: Logger.Logger<unknown, unknown>): Layer.Layer<never>;
}
export declare const contextExports: ContextExports;
export declare const layerExports: LayerExports;
export declare const loggerExports: LoggerExports;
export {};
//# sourceMappingURL=compat.d.ts.map