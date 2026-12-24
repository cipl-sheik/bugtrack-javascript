let _bugtrack_core = require("@bugtrack/core");
let solid_js = require("solid-js");
// src/solid2/client/errors.ts
const INTEGRATION_NAME = "SolidErrors";
/**
* Captures errors that a Solid `<Errored>` boundary catches and renders a fallback for.
* Errors no boundary catches are already captured by the browser SDK's global handlers.
*/
const solidErrorsIntegration = (0, _bugtrack_core.defineIntegration)(() => {
	return {
		name: INTEGRATION_NAME,
		setup() {
			(0, solid_js.configureClientErrors)({ onError(error, { ownerPath, boundaryPath }) {
				(0, _bugtrack_core.captureException)(error, {
					mechanism: {
						type: "auto.function.solid.error_boundary",
						handled: true
					},
					captureContext: { contexts: { solid: {
						owner_path: ownerPath,
						boundary_path: boundaryPath
					} } }
				});
			} });
		}
	};
});
exports.solidErrorsIntegration = solidErrorsIntegration;

//# sourceMappingURL=errors.js.map