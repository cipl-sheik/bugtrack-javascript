let _bugtrack_core_browser = require("@bugtrack/core/browser");
const require_tracer = require("../tracer.js");
// src/client/tracer.ts
/**
* Effect `Tracer` that records Effect spans as BugTrack spans in browser clients.
*
* Wrapped in an arrow rather than passed by reference so the import binding is read per span. That
* keeps the browser variant substitutable (mocks, bundler interop) exactly as it was when the tracer
* called it directly.
*/
const Tracer = require_tracer.makeBugTrackTracer((options) => (0, _bugtrack_core_browser.startInactiveSpan)(options), false);
/**
* Layer that records Effect spans as BugTrack spans in browser clients.
*/
const layerTracer = require_tracer.makeTracerLayer(Tracer);
exports.Tracer = Tracer;
exports.layerTracer = layerTracer;

//# sourceMappingURL=tracer.js.map