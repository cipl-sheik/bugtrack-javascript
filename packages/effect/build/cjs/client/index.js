let effect_Layer = require("effect/Layer");
const require_errorReporter = require("../errorReporter.js");
const require_sdk = require("./sdk.js");
// src/client/index.ts
/**
* Creates an Effect Layer that initializes BugTrack for browser clients.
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
* import * as BugTrack from '@bugtrack/effect/client';
* import { Layer } from 'effect';
*
* const BugTrackLayer = Layer.mergeAll(
*   BugTrack.layer({
*     dsn: '__DSN__',
*     integrations: [BugTrack.browserTracingIntegration()],
*     tracesSampleRate: 1.0,
*   }),
*   BugTrack.layerTracer,
*   BugTrack.layerLogger,
* );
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