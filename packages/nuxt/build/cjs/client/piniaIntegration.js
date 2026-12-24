let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_vue = require("@bugtrack/vue");
// src/client/piniaIntegration.ts
const INTEGRATION_NAME = "Pinia";
const _piniaIntegration = ((pinia, options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup() {
			if (!pinia || typeof pinia === "object" && !("use" in pinia)) (0, _bugtrack_core.consoleSandbox)(() => {
				console.warn("[BugTrack] The Pinia integration was added, but the passed parameter `pinia` has the wrong value. Make sure to enable Pinia by adding `\"@pinia/nuxt\"` to the Nuxt modules array and pass pinia to BugTrack with `piniaIntegration(usePinia())`. Current value of `pinia`:", pinia);
			});
			else pinia.use((0, _bugtrack_vue.createBugTrackPiniaPlugin)(options));
		}
	};
});
const definedPiniaIntegration = (0, _bugtrack_core.defineIntegration)(_piniaIntegration);
/**
* Adds Pinia store state to events and records store actions as breadcrumbs.
*
* This only works if "@pinia/nuxt" is added to the `modules` array.
*/
const piniaIntegration = (pinia, options = {}) => {
	const integration = definedPiniaIntegration(pinia, options);
	integration._options = options;
	return integration;
};
exports.piniaIntegration = piniaIntegration;

//# sourceMappingURL=piniaIntegration.js.map