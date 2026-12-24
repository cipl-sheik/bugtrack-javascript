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
export declare function bugtrackOnError(error: unknown, { errorInfo, }: {
    errorInfo?: React.ErrorInfo;
}): void;
//# sourceMappingURL=bugtrackOnError.d.ts.map