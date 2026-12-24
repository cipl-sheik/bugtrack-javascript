import { captureException } from "@bugtrack/core";
import { captureReactException } from "@bugtrack/react";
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
	if (errorInfo) captureReactException(error, errorInfo, { mechanism });
	else captureException(error, { mechanism });
}
export { bugtrackOnError };

//# sourceMappingURL=bugtrackOnError.js.map