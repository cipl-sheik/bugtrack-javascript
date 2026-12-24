let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_metrics = require("@bugtrack/conventions/metrics");
let _bugtrack_core = require("@bugtrack/core");
const require_performanceObserver = require("../instrumentation/performanceObserver.js");
const require_utils = require("./utils.js");
// src/performance/elementTiming.ts
const INTEGRATION_NAME = "ElementTiming";
const _elementTimingIntegration = (() => {
	return {
		name: INTEGRATION_NAME,
		setup() {
			if (!require_utils.getBrowserPerformanceAPI() || !(0, _bugtrack_core.browserPerformanceTimeOrigin)()) return;
			require_performanceObserver.addPerformanceInstrumentationHandler("element", ({ entries }) => {
				for (const entry of entries) {
					const elementEntry = entry;
					if (!elementEntry.identifier) continue;
					const identifier = elementEntry.identifier;
					const paintType = elementEntry.name;
					const renderTime = elementEntry.renderTime;
					const loadTime = elementEntry.loadTime;
					const metricAttributes = {
						[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.browser.element_timing",
						[_bugtrack_conventions_attributes.UI_ELEMENT_IDENTIFIER]: identifier
					};
					if (paintType) metricAttributes[_bugtrack_conventions_attributes.UI_ELEMENT_PAINT_TYPE] = paintType;
					if (elementEntry.id) metricAttributes[_bugtrack_conventions_attributes.UI_ELEMENT_ID] = elementEntry.id;
					if (elementEntry.element) metricAttributes[_bugtrack_conventions_attributes.UI_ELEMENT_TYPE] = elementEntry.element.tagName.toLowerCase();
					if (elementEntry.url) metricAttributes[_bugtrack_conventions_attributes.UI_ELEMENT_URL] = (0, _bugtrack_core.filterCollectedUrl)(elementEntry.url);
					if (elementEntry.naturalWidth) metricAttributes[_bugtrack_conventions_attributes.UI_ELEMENT_WIDTH] = elementEntry.naturalWidth;
					if (elementEntry.naturalHeight) metricAttributes[_bugtrack_conventions_attributes.UI_ELEMENT_HEIGHT] = elementEntry.naturalHeight;
					if (renderTime > 0) _bugtrack_core.metrics.distribution(_bugtrack_conventions_metrics.UI_ELEMENT_RENDER_TIME, renderTime, {
						unit: "millisecond",
						attributes: metricAttributes
					});
					if (loadTime > 0) _bugtrack_core.metrics.distribution(_bugtrack_conventions_metrics.UI_ELEMENT_LOAD_TIME, loadTime, {
						unit: "millisecond",
						attributes: metricAttributes
					});
				}
			});
		}
	};
});
/**
* Captures [Element Timing API](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceElementTiming)
* data as BugTrack metrics.
*
* To mark an element for tracking, add the `elementtiming` HTML attribute:
* ```html
* <img src="hero.jpg" elementtiming="hero-image" />
* <p elementtiming="hero-text">Welcome!</p>
* ```
*
* This emits `ui.element.render_time` and `ui.element.load_time` (for images)
* as distribution metrics, tagged with the element's identifier and paint type.
*/
const elementTimingIntegration = (0, _bugtrack_core.defineIntegration)(_elementTimingIntegration);
/**
* @deprecated Use `elementTimingIntegration` instead. This function is a no-op and will be removed in a future version.
*/
function startTrackingElementTiming() {
	return () => void 0;
}
exports.elementTimingIntegration = elementTimingIntegration;
exports.startTrackingElementTiming = startTrackingElementTiming;

//# sourceMappingURL=elementTiming.js.map