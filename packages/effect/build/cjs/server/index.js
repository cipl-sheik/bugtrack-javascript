let effect_Layer = require("effect/Layer");
const require_errorReporter = require("../errorReporter.js");
const require_sdk = require("./sdk.js");
// src/server/index.ts
/**
* Creates an Effect Layer that initializes BugTrack for Node.js servers.
*
* On Effect v4 the layer also registers a BugTrack `ErrorReporter`, so failures passing through
* `Effect.withErrorReporting`, `ErrorReporter.report` or the built-in HTTP and RPC boundaries are captured.
*
* To enable Effect tracing, logs, or metrics, merge the respective layers:
* - `BugTrack.layerTracer` for tracing
* - `BugTrack.layerLogger` for logs
* - `BugTrack.layerMetrics` for metrics
*
* @example
* ```typescript
* import * as BugTrack from '@bugtrack/effect/server';
* import { NodeRuntime } from '@effect/platform-node';
* import { Layer } from 'effect';
* import { HttpLayer } from './Http.js';
*
* const BugTrackLayer = Layer.mergeAll(
*   BugTrack.layer({ dsn: '__DSN__', tracesSampleRate: 1.0 }),
*   BugTrack.layerTracer,
*   BugTrack.layerLogger,
*   BugTrack.layerMetrics,
* );
*
* const MainLayer = HttpLayer.pipe(Layer.provide(BugTrackLayer));
* MainLayer.pipe(Layer.launch, NodeRuntime.runMain);
* ```
*/
function layer(options) {
	return (0, effect_Layer.merge)((0, effect_Layer.suspend)(() => {
		require_sdk.init(options);
		return effect_Layer.empty;
	}), require_errorReporter.makeBugTrackErrorReporterLayer());
}
exports.init = require_sdk.init;
exports.layer = layer;

//# sourceMappingURL=index.js.map