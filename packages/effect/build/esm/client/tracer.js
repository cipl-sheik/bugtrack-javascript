import { startInactiveSpan } from "@bugtrack/core/browser";
import { makeBugTrackTracer, makeTracerLayer } from "../tracer.js";
// src/client/tracer.ts
/**
* Effect `Tracer` that records Effect spans as BugTrack spans in browser clients.
*
* Wrapped in an arrow rather than passed by reference so the import binding is read per span. That
* keeps the browser variant substitutable (mocks, bundler interop) exactly as it was when the tracer
* called it directly.
*/
const Tracer = makeBugTrackTracer((options) => startInactiveSpan(options), false);
/**
* Layer that records Effect spans as BugTrack spans in browser clients.
*/
const layerTracer = makeTracerLayer(Tracer);
export { Tracer, layerTracer };

//# sourceMappingURL=tracer.js.map