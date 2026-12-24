let _bugtrack_core = require("@bugtrack/core");
let _solidjs_web = require("@solidjs/web");
// src/solid2/server/errors.ts
const INTEGRATION_NAME = "SolidServerErrors";
/**
* Captures errors that Solid's server runtime handles or fails on: a rendered `<Errored>` fallback,
* a failed server function and a failed request.
*/
const solidServerErrorsIntegration = (0, _bugtrack_core.defineIntegration)(() => {
	return {
		name: INTEGRATION_NAME,
		setup() {
			(0, _solidjs_web.configureServerErrors)({ onError(error, { kind, handling, boundary, functionId, ownerPath, boundaryPath }) {
				(0, _bugtrack_core.captureException)(error, {
					mechanism: {
						type: "auto.function.solid.server",
						handled: handling !== "failed",
						data: {
							kind,
							handling
						}
					},
					captureContext: { contexts: { solid: {
						kind,
						handling,
						boundary,
						function_id: functionId,
						owner_path: ownerPath,
						boundary_path: boundaryPath
					} } }
				});
			} });
		}
	};
});
exports.solidServerErrorsIntegration = solidServerErrorsIntegration;

//# sourceMappingURL=errors.js.map