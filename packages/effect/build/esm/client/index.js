import { empty, merge, suspend } from "effect/Layer";
import { makeBugTrackErrorReporterLayer } from "../errorReporter.js";
import { init } from "./sdk.js";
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
	return merge(suspend(() => {
		init(options);
		return empty;
	}), makeBugTrackErrorReporterLayer());
}
export { init, layer };

//# sourceMappingURL=index.js.map