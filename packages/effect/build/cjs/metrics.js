const require_runtime = require("./_virtual/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let effect_Context = require("effect/Context");
let effect_Effect = require("effect/Effect");
let effect_Layer = require("effect/Layer");
let effect_Metric = require("effect/Metric");
let effect_Schedule = require("effect/Schedule");
const require_compat = require("./compat.js");
effect_Context = require_runtime.__toESM(effect_Context);
effect_Effect = require_runtime.__toESM(effect_Effect);
effect_Layer = require_runtime.__toESM(effect_Layer);
effect_Metric = require_runtime.__toESM(effect_Metric);
effect_Schedule = require_runtime.__toESM(effect_Schedule);
// src/metrics.ts
const V3_COUNTER_STATE_TYPE_ID = Symbol.for("effect/MetricState/Counter");
const V3_GAUGE_STATE_TYPE_ID = Symbol.for("effect/MetricState/Gauge");
const V3_HISTOGRAM_STATE_TYPE_ID = Symbol.for("effect/MetricState/Histogram");
const V3_SUMMARY_STATE_TYPE_ID = Symbol.for("effect/MetricState/Summary");
const V3_FREQUENCY_STATE_TYPE_ID = Symbol.for("effect/MetricState/Frequency");
function labelsToAttributes(labels) {
	return labels.reduce((acc, label) => ({
		...acc,
		[label.key]: label.value
	}), {});
}
function getMetricIdV3(pair) {
	const tags = pair.metricKey.tags.map((t) => `${t.key}=${t.value}`).join(",");
	return `${pair.metricKey.name}:${tags}`;
}
function getMetricIdV4(snapshot) {
	const attrs = snapshot.attributes ? Object.entries(snapshot.attributes).map(([k, v]) => `${k}=${v}`).join(",") : "";
	return `${snapshot.id}:${attrs}`;
}
function sendV3MetricToBugTrack(pair, previousCounterValues) {
	const { metricKey, metricState } = pair;
	const name = metricKey.name;
	const attributes = labelsToAttributes(metricKey.tags);
	const metricId = getMetricIdV3(pair);
	const state = metricState;
	if (state[V3_COUNTER_STATE_TYPE_ID] !== void 0) {
		const currentValue = Number(metricState.count);
		const delta = currentValue - (previousCounterValues.get(metricId) ?? 0);
		if (delta > 0) _bugtrack_core.metrics.count(name, delta, { attributes });
		previousCounterValues.set(metricId, currentValue);
	} else if (state[V3_GAUGE_STATE_TYPE_ID] !== void 0) {
		const value = Number(metricState.value);
		_bugtrack_core.metrics.gauge(name, value, { attributes });
	} else if (state[V3_HISTOGRAM_STATE_TYPE_ID] !== void 0 || state[V3_SUMMARY_STATE_TYPE_ID] !== void 0) {
		_bugtrack_core.metrics.gauge(`${name}.sum`, metricState.sum ?? 0, { attributes });
		_bugtrack_core.metrics.gauge(`${name}.count`, Number(metricState.count ?? 0), { attributes });
		_bugtrack_core.metrics.gauge(`${name}.min`, metricState.min ?? 0, { attributes });
		_bugtrack_core.metrics.gauge(`${name}.max`, metricState.max ?? 0, { attributes });
	} else if (state[V3_FREQUENCY_STATE_TYPE_ID] !== void 0 && metricState.occurrences) for (const [word, count] of metricState.occurrences) _bugtrack_core.metrics.count(name, count, { attributes: {
		...attributes,
		word
	} });
}
function sendV4MetricToBugTrack(snapshot, previousCounterValues) {
	const name = snapshot.id;
	const attributes = snapshot.attributes ? { ...snapshot.attributes } : {};
	const metricId = getMetricIdV4(snapshot);
	switch (snapshot.type) {
		case "Counter": {
			const currentValue = Number(snapshot.state.count);
			const delta = currentValue - (previousCounterValues.get(metricId) ?? 0);
			if (delta > 0) _bugtrack_core.metrics.count(name, delta, { attributes });
			previousCounterValues.set(metricId, currentValue);
			break;
		}
		case "Gauge": {
			const value = Number(snapshot.state.value);
			_bugtrack_core.metrics.gauge(name, value, { attributes });
			break;
		}
		case "Histogram":
		case "Summary":
			_bugtrack_core.metrics.gauge(`${name}.sum`, snapshot.state.sum ?? 0, { attributes });
			_bugtrack_core.metrics.gauge(`${name}.count`, snapshot.state.count ?? 0, { attributes });
			_bugtrack_core.metrics.gauge(`${name}.min`, snapshot.state.min ?? 0, { attributes });
			_bugtrack_core.metrics.gauge(`${name}.max`, snapshot.state.max ?? 0, { attributes });
			break;
		case "Frequency": for (const [word, count] of snapshot.state.occurrences) _bugtrack_core.metrics.count(name, count, { attributes: {
			...attributes,
			word
		} });
	}
}
const MetricModule = effect_Metric;
const snapshotUnsafe = MetricModule["snapshotUnsafe"];
const unsafeSnapshot = MetricModule["unsafeSnapshot"];
function flushMetricsToBugTrack(previousCounterValues) {
	if (snapshotUnsafe) {
		const snapshots = snapshotUnsafe(effect_Context.empty());
		for (const snapshot of snapshots) sendV4MetricToBugTrack(snapshot, previousCounterValues);
	} else if (unsafeSnapshot) {
		const snapshots = unsafeSnapshot();
		for (const pair of snapshots) sendV3MetricToBugTrack(pair, previousCounterValues);
	}
}
function createMetricsReporterEffect(previousCounterValues) {
	const schedule = effect_Schedule.spaced("10 seconds");
	return effect_Effect.repeat(effect_Effect.sync(() => flushMetricsToBugTrack(previousCounterValues)), schedule).pipe(effect_Effect.asVoid, effect_Effect.interruptible);
}
/**
* Effect Layer that periodically flushes metrics to BugTrack.
* The layer manages its own state for delta counter calculations,
* which is automatically cleaned up when the layer is finalized.
*/
const layerMetrics = (require_compat.isEffectV4 ? effect_Layer.effectDiscard : require_compat.layerExports.scopedDiscard)(effect_Effect.gen(function* () {
	const previousCounterValues = /* @__PURE__ */ new Map();
	yield* effect_Effect.acquireRelease(effect_Effect.void, () => effect_Effect.sync(() => {
		previousCounterValues.clear();
	}));
	yield* effect_Effect.forkScoped(createMetricsReporterEffect(previousCounterValues));
}));
exports.layerMetrics = layerMetrics;

//# sourceMappingURL=metrics.js.map