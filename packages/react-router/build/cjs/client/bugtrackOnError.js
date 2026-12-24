let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_react = require("@bugtrack/react");
// src/client/bugtrackOnError.ts
/**
* A handler function for React Router's `onError` prop on `HydratedRouter`.
*
* Reports errors to BugTrack.
*
* @example (entry.client.tsx)
* ```tsx
* import { bugtrackOnError } from '@bugtrack/react-router';
*
* startTransition(() => {
*   hydrateRoot(
*     document,
*     <HydratedRouter onError={bugtrackOnError} />
*   );
* });
* ```
*/
function bugtrackOnError(error, { errorInfo }) {
	const mechanism = {
		handled: false,
		type: "auto.function.react_router.on_error"
	};
	if (errorInfo) (0, _bugtrack_react.captureReactException)(error, errorInfo, { mechanism });
	else (0, _bugtrack_core.captureException)(error, { mechanism });
}
exports.bugtrackOnError = bugtrackOnError;

//# sourceMappingURL=bugtrackOnError.js.map