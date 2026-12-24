import { getIntegrationsToSetup } from "@bugtrack/core";
import { filterHonoIntegration } from "./filterHonoIntegration.js";
// src/shared/buildFilteredIntegrations.ts
/**
* Builds an `integrations` callback that removes the default Hono integration
* to prevent double instrumentation.
*/
function buildFilteredIntegrations(userIntegrations, filterUserIntegrations) {
	if (Array.isArray(userIntegrations)) {
		const integrations = filterUserIntegrations ? userIntegrations.filter(filterHonoIntegration) : userIntegrations;
		return (defaults) => getIntegrationsToSetup({
			defaultIntegrations: defaults.filter(filterHonoIntegration),
			integrations
		});
	}
	if (typeof userIntegrations === "function") return filterUserIntegrations ? (defaults) => userIntegrations(defaults).filter(filterHonoIntegration) : (defaults) => userIntegrations(defaults.filter(filterHonoIntegration));
	return (defaults) => defaults.filter(filterHonoIntegration);
}
export { buildFilteredIntegrations };

//# sourceMappingURL=buildFilteredIntegrations.js.map