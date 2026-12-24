import { captureException, defineIntegration } from "@bugtrack/core";
import { configureClientErrors } from "solid-js";
// src/solid2/client/errors.ts
const INTEGRATION_NAME = "SolidErrors";
/**
* Captures errors that a Solid `<Errored>` boundary catches and renders a fallback for.
* Errors no boundary catches are already captured by the browser SDK's global handlers.
*/
const solidErrorsIntegration = defineIntegration(() => {
	return {
		name: INTEGRATION_NAME,
		setup() {
			configureClientErrors({ onError(error, { ownerPath, boundaryPath }) {
				captureException(error, {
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
export { solidErrorsIntegration };

//# sourceMappingURL=errors.js.map