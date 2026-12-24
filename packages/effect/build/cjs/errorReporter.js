const require_runtime = require("./_virtual/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let effect_Effect = require("effect/Effect");
let effect_Layer = require("effect/Layer");
const require_compat = require("./compat.js");
effect_Effect = require_runtime.__toESM(effect_Effect);
effect_Layer = require_runtime.__toESM(effect_Layer);
// src/errorReporter.ts
const TYPE_ID = "~effect/ErrorReporter";
const IGNORE = "~effect/ErrorReporter/ignore";
const SEVERITY = "~effect/ErrorReporter/severity";
const ATTRIBUTES = "~effect/ErrorReporter/attributes";
/**
* Reference to the reporters that Effect calls for a reported failure. Effect looks up references by key, so it
* resolves to the same entry as `ErrorReporter.CurrentErrorReporters`. `undefined` on Effect v3.
*/
const CurrentErrorReporters = require_compat.isEffectV4 ? require_compat.contextExports.Reference("effect/ErrorReporter/CurrentErrorReporters", { defaultValue: () => /* @__PURE__ */ new Set() }) : void 0;
const SEVERITY_TO_LEVEL = /* @__PURE__ */ new Map([
	["Fatal", "fatal"],
	["Error", "error"],
	["Warn", "warning"],
	["Info", "info"],
	["Debug", "debug"],
	["Trace", "debug"]
]);
const reported = /* @__PURE__ */ new WeakSet();
/**
* One instance for every BugTrack layer, so the reporters set holds it once even when the layer is provided twice.
*/
const bugtrackErrorReporter = {
	[TYPE_ID]: TYPE_ID,
	report({ cause }) {
		if (reported.has(cause)) return;
		reported.add(cause);
		for (const reason of cause.reasons) {
			if (reason._tag === "Interrupt") continue;
			const error = reason._tag === "Fail" ? reason.error : reason.defect;
			if ((0, _bugtrack_core.isObjectLike)(error)) {
				if (reported.has(error) || error[IGNORE] === true) continue;
				reported.add(error);
			}
			(0, _bugtrack_core.captureException)(error, {
				mechanism: {
					type: "auto.function.effect.error_reporter",
					handled: false
				},
				captureContext: {
					level: (0, _bugtrack_core.isObjectLike)(error) && SEVERITY_TO_LEVEL.get(error[SEVERITY]) || "error",
					extra: (0, _bugtrack_core.isObjectLike)(error) ? { ...error[ATTRIBUTES] } : void 0
				}
			});
		}
	}
};
/**
* Registers a BugTrack `ErrorReporter` for `Effect.withErrorReporting`, `ErrorReporter.report` and the
* built-in HTTP and RPC reporting boundaries. Existing reporters are kept.
*
* Effect v3 has no `ErrorReporter` API, so the returned layer is empty there.
*/
function makeBugTrackErrorReporterLayer() {
	if (!CurrentErrorReporters) return effect_Layer.empty;
	return effect_Layer.effect(CurrentErrorReporters, effect_Effect.gen(function* () {
		const reporters = new Set(yield* CurrentErrorReporters);
		reporters.add(bugtrackErrorReporter);
		return reporters;
	}));
}
exports.makeBugTrackErrorReporterLayer = makeBugTrackErrorReporterLayer;

//# sourceMappingURL=errorReporter.js.map