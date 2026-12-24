let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let perf_hooks = require("perf_hooks");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_node = require("@bugtrack/node");
// src/integrations/bunRuntimeMetrics.ts
const INTEGRATION_NAME = "BunRuntimeMetrics";
const DEFAULT_INTERVAL_MS = 3e4;
/**
* Automatically collects Bun runtime metrics and emits them to BugTrack.
*
* @example
* ```ts
* BugTrack.init({
*   integrations: [
*     BugTrack.bunRuntimeMetricsIntegration(),
*   ],
* });
* ```
*/
const bunRuntimeMetricsIntegration = (0, _bugtrack_core.defineIntegration)((options = {}) => {
	const collectionIntervalMs = (0, _bugtrack_node._INTERNAL_normalizeCollectionInterval)(options.collectionIntervalMs ?? DEFAULT_INTERVAL_MS, INTEGRATION_NAME, DEFAULT_INTERVAL_MS);
	const collect = {
		cpuUtilization: true,
		memHeapUsed: true,
		memHeapTotal: true,
		memRss: true,
		eventLoopUtilization: true,
		uptime: true,
		cpuTime: false,
		memExternal: false,
		...options.collect
	};
	const needsCpu = collect.cpuUtilization || collect.cpuTime;
	let intervalId;
	let prevCpuUsage;
	let prevElu;
	let prevFlushTime = 0;
	let eluAvailable = false;
	const METRIC_ATTRIBUTES = { attributes: { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.bun.runtime_metrics" } };
	const METRIC_ATTRIBUTES_BYTE = {
		unit: "byte",
		attributes: { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.bun.runtime_metrics" }
	};
	const METRIC_ATTRIBUTES_SECOND = {
		unit: "second",
		attributes: { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.bun.runtime_metrics" }
	};
	function collectMetrics() {
		const now = (0, _bugtrack_core._INTERNAL_safeDateNow)();
		const elapsed = now - prevFlushTime;
		if (needsCpu && prevCpuUsage !== void 0) {
			const delta = process.cpuUsage(prevCpuUsage);
			if (collect.cpuTime) {
				_bugtrack_core.metrics.gauge("bun.runtime.cpu.user", delta.user / 1e6, METRIC_ATTRIBUTES_SECOND);
				_bugtrack_core.metrics.gauge("bun.runtime.cpu.system", delta.system / 1e6, METRIC_ATTRIBUTES_SECOND);
			}
			if (collect.cpuUtilization && elapsed > 0) _bugtrack_core.metrics.gauge("bun.runtime.cpu.utilization", (delta.user + delta.system) / (elapsed * 1e3), METRIC_ATTRIBUTES);
			prevCpuUsage = process.cpuUsage();
		}
		if (collect.memRss || collect.memHeapUsed || collect.memHeapTotal || collect.memExternal) {
			const mem = process.memoryUsage();
			if (collect.memRss) _bugtrack_core.metrics.gauge("bun.runtime.mem.rss", mem.rss, METRIC_ATTRIBUTES_BYTE);
			if (collect.memHeapUsed) _bugtrack_core.metrics.gauge("bun.runtime.mem.heap_used", mem.heapUsed, METRIC_ATTRIBUTES_BYTE);
			if (collect.memHeapTotal) _bugtrack_core.metrics.gauge("bun.runtime.mem.heap_total", mem.heapTotal, METRIC_ATTRIBUTES_BYTE);
			if (collect.memExternal) {
				_bugtrack_core.metrics.gauge("bun.runtime.mem.external", mem.external, METRIC_ATTRIBUTES_BYTE);
				_bugtrack_core.metrics.gauge("bun.runtime.mem.array_buffers", mem.arrayBuffers, METRIC_ATTRIBUTES_BYTE);
			}
		}
		if (collect.eventLoopUtilization && eluAvailable && prevElu !== void 0) {
			const currentElu = perf_hooks.performance.eventLoopUtilization();
			const delta = perf_hooks.performance.eventLoopUtilization(currentElu, prevElu);
			_bugtrack_core.metrics.gauge("bun.runtime.event_loop.utilization", delta.utilization, METRIC_ATTRIBUTES);
			prevElu = currentElu;
		}
		if (collect.uptime && elapsed > 0) _bugtrack_core.metrics.count("bun.runtime.process.uptime", elapsed / 1e3, METRIC_ATTRIBUTES_SECOND);
		prevFlushTime = now;
	}
	return {
		name: INTEGRATION_NAME,
		setup() {
			if (needsCpu) prevCpuUsage = process.cpuUsage();
			if (collect.eventLoopUtilization) try {
				prevElu = perf_hooks.performance.eventLoopUtilization();
				eluAvailable = true;
			} catch {}
			prevFlushTime = (0, _bugtrack_core._INTERNAL_safeDateNow)();
			if (intervalId) clearInterval(intervalId);
			intervalId = (0, _bugtrack_core_server._INTERNAL_safeUnref)(setInterval(collectMetrics, collectionIntervalMs));
		}
	};
});
exports.bunRuntimeMetricsIntegration = bunRuntimeMetricsIntegration;

//# sourceMappingURL=bunRuntimeMetrics.js.map