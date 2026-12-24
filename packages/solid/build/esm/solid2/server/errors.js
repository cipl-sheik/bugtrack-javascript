import { captureException, defineIntegration } from "@bugtrack/core";
import { configureServerErrors } from "@solidjs/web";
// src/solid2/server/errors.ts
const INTEGRATION_NAME = "SolidServerErrors";
/**
* Captures errors that Solid's server runtime handles or fails on: a rendered `<Errored>` fallback,
* a failed server function and a failed request.
*/
const solidServerErrorsIntegration = defineIntegration(() => {
	return {
		name: INTEGRATION_NAME,
		setup() {
			configureServerErrors({ onError(error, { kind, handling, boundary, functionId, ownerPath, boundaryPath }) {
				captureException(error, {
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
export { solidServerErrorsIntegration };

//# sourceMappingURL=errors.js.map