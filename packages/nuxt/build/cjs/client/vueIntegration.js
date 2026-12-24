let _bugtrack_core = require("@bugtrack/core");
// src/client/vueIntegration.ts
/**
* Captures errors from Vue components in Nuxt apps and traces component lifecycles.
*/
const vueIntegration = (0, _bugtrack_core.defineIntegration)((options = {}) => {
	return {
		name: "NuxtVueIntegration",
		setup() {
			_bugtrack_core.GLOBAL_OBJ._bugtrackNuxtVueIntegrationOptions = options;
		}
	};
});
exports.vueIntegration = vueIntegration;

//# sourceMappingURL=vueIntegration.js.map