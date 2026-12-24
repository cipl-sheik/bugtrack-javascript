let _bugtrack_core = require("@bugtrack/core");
const require_filterHonoIntegration = require("./filterHonoIntegration.js");
// src/shared/buildFilteredIntegrations.ts
/**
* Builds an `integrations` callback that removes the default Hono integration
* to prevent double instrumentation.
*/
function buildFilteredIntegrations(userIntegrations, filterUserIntegrations) {
	if (Array.isArray(userIntegrations)) {
		const integrations = filterUserIntegrations ? userIntegrations.filter(require_filterHonoIntegration.filterHonoIntegration) : userIntegrations;
		return (defaults) => (0, _bugtrack_core.getIntegrationsToSetup)({
			defaultIntegrations: defaults.filter(require_filterHonoIntegration.filterHonoIntegration),
			integrations
		});
	}
	if (typeof userIntegrations === "function") return filterUserIntegrations ? (defaults) => userIntegrations(defaults).filter(require_filterHonoIntegration.filterHonoIntegration) : (defaults) => userIntegrations(defaults.filter(require_filterHonoIntegration.filterHonoIntegration));
	return (defaults) => defaults.filter(require_filterHonoIntegration.filterHonoIntegration);
}
exports.buildFilteredIntegrations = buildFilteredIntegrations;

//# sourceMappingURL=buildFilteredIntegrations.js.map