let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
const require_helpers = require("../helpers.js");
// src/integrations/culturecontext.ts
const INTEGRATION_NAME = "CultureContext";
const _cultureContextIntegration = (() => {
	return {
		name: INTEGRATION_NAME,
		preprocessEvent(event) {
			const culture = getCultureContext();
			if (culture) event.contexts = {
				...event.contexts,
				culture: {
					...culture,
					...event.contexts?.culture
				}
			};
		},
		processSegmentSpan(span) {
			const culture = getCultureContext();
			if (culture) (0, _bugtrack_core.safeSetSpanJSONAttributes)(span, {
				[_bugtrack_conventions_attributes.CULTURE_LOCALE]: culture.locale,
				[_bugtrack_conventions_attributes.CULTURE_TIMEZONE]: culture.timezone,
				[_bugtrack_conventions_attributes.CULTURE_CALENDAR]: culture.calendar
			});
		}
	};
});
/**
* Adds the user's locale, timezone and calendar to events.
*
* @example
* ```js
* import * as BugTrack from '@bugtrack/browser';
*
* BugTrack.init({
*   integrations: [BugTrack.cultureContextIntegration()],
* });
* ```
*/
const cultureContextIntegration = (0, _bugtrack_core.defineIntegration)(_cultureContextIntegration);
/**
* Returns the culture context from the browser's Intl API.
*/
function getCultureContext() {
	try {
		const intl = require_helpers.WINDOW.Intl;
		if (!intl) return;
		const options = intl.DateTimeFormat().resolvedOptions();
		return {
			locale: options.locale,
			timezone: options.timeZone,
			calendar: options.calendar
		};
	} catch {
		return;
	}
}
exports.cultureContextIntegration = cultureContextIntegration;

//# sourceMappingURL=culturecontext.js.map