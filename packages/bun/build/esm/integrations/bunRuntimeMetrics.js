import { BUGTRACK_ORIGIN } from "@bugtrack/conventions/attributes";
import { performance } from "perf_hooks";
import { _INTERNAL_safeDateNow, defineIntegration, metrics } from "@bugtrack/core";
import { _INTERNAL_safeUnref } from "@bugtrack/core/server";
import { _INTERNAL_normalizeCollectionInterval } from "@bugtrack/node";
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
const bunRuntimeMetricsIntegration = defineIntegration((options = {}) => {
	const collectionIntervalMs = _INTERNAL_normalizeCollectionInterval(options.collectionIntervalMs ?? DEFAULT_INTERVAL_MS, INTEGRATION_NAME, DEFAULT_INTERVAL_MS);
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
	const METRIC_ATTRIBUTES = { attributes: { [BUGTRACK_ORIGIN]: "auto.bun.runtime_metrics" } };
	const METRIC_ATTRIBUTES_BYTE = {
		unit: "byte",
		attributes: { [BUGTRACK_ORIGIN]: "auto.bun.runtime_metrics" }
	};
	const METRIC_ATTRIBUTES_SECOND = {
		unit: "second",
		attributes: { [BUGTRACK_ORIGIN]: "auto.bun.runtime_metrics" }
	};
	function collectMetrics() {
		const now = _INTERNAL_safeDateNow();
		const elapsed = now - prevFlushTime;
		if (needsCpu && prevCpuUsage !== void 0) {
			const delta = process.cpuUsage(prevCpuUsage);
			if (collect.cpuTime) {
				metrics.gauge("bun.runtime.cpu.user", delta.user / 1e6, METRIC_ATTRIBUTES_SECOND);
				metrics.gauge("bun.runtime.cpu.system", delta.system / 1e6, METRIC_ATTRIBUTES_SECOND);
			}
			if (collect.cpuUtilization && elapsed > 0) metrics.gauge("bun.runtime.cpu.utilization", (delta.user + delta.system) / (elapsed * 1e3), METRIC_ATTRIBUTES);
			prevCpuUsage = process.cpuUsage();
		}
		if (collect.memRss || collect.memHeapUsed || collect.memHeapTotal || collect.memExternal) {
			const mem = process.memoryUsage();
			if (collect.memRss) metrics.gauge("bun.runtime.mem.rss", mem.rss, METRIC_ATTRIBUTES_BYTE);
			if (collect.memHeapUsed) metrics.gauge("bun.runtime.mem.heap_used", mem.heapUsed, METRIC_ATTRIBUTES_BYTE);
			if (collect.memHeapTotal) metrics.gauge("bun.runtime.mem.heap_total", mem.heapTotal, METRIC_ATTRIBUTES_BYTE);
			if (collect.memExternal) {
				metrics.gauge("bun.runtime.mem.external", mem.external, METRIC_ATTRIBUTES_BYTE);
				metrics.gauge("bun.runtime.mem.array_buffers", mem.arrayBuffers, METRIC_ATTRIBUTES_BYTE);
			}
		}
		if (collect.eventLoopUtilization && eluAvailable && prevElu !== void 0) {
			const currentElu = performance.eventLoopUtilization();
			const delta = performance.eventLoopUtilization(currentElu, prevElu);
			metrics.gauge("bun.runtime.event_loop.utilization", delta.utilization, METRIC_ATTRIBUTES);
			prevElu = currentElu;
		}
		if (collect.uptime && elapsed > 0) metrics.count("bun.runtime.process.uptime", elapsed / 1e3, METRIC_ATTRIBUTES_SECOND);
		prevFlushTime = now;
	}
	return {
		name: INTEGRATION_NAME,
		setup() {
			if (needsCpu) prevCpuUsage = process.cpuUsage();
			if (collect.eventLoopUtilization) try {
				prevElu = performance.eventLoopUtilization();
				eluAvailable = true;
			} catch {}
			prevFlushTime = _INTERNAL_safeDateNow();
			if (intervalId) clearInterval(intervalId);
			intervalId = _INTERNAL_safeUnref(setInterval(collectMetrics, collectionIntervalMs));
		}
	};
});
export { bunRuntimeMetricsIntegration };

//# sourceMappingURL=bunRuntimeMetrics.js.map