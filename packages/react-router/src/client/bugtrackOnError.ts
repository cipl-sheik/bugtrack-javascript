import { captureException } from '@bugtrack/core';
import { captureReactException } from '@bugtrack/react';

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
export function bugtrackOnError(
  error: unknown,
  {
    errorInfo,
  }: {
    errorInfo?: React.ErrorInfo;
  },
): void {
  const mechanism = { handled: false, type: 'auto.function.react_router.on_error' };

  if (errorInfo) {
    captureReactException(error, errorInfo, { mechanism });
  } else {
    captureException(error, { mechanism });
  }
}
