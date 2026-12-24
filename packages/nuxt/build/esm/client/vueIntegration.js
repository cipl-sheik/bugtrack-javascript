import { GLOBAL_OBJ, defineIntegration } from "@bugtrack/core";
// src/client/vueIntegration.ts
/**
* Captures errors from Vue components in Nuxt apps and traces component lifecycles.
*/
const vueIntegration = defineIntegration((options = {}) => {
	return {
		name: "NuxtVueIntegration",
		setup() {
			GLOBAL_OBJ._bugtrackNuxtVueIntegrationOptions = options;
		}
	};
});
export { vueIntegration };

//# sourceMappingURL=vueIntegration.js.map