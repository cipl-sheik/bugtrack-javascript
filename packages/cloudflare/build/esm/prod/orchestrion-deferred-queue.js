// src/orchestrion-deferred-queue.ts
function getDeferredEvents() {
	var _ref;
	const marker = (_ref = globalThis).__BUGTRACK_ORCHESTRION__ ?? (_ref.__BUGTRACK_ORCHESTRION__ = {});
	return marker.deferredChannelEvents ?? (marker.deferredChannelEvents = []);
}
export { getDeferredEvents };

//# sourceMappingURL=orchestrion-deferred-queue.js.map