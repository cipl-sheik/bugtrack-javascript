import type { fastifyIntegration } from './bugtrack';

type ShouldHandleError = NonNullable<NonNullable<Parameters<typeof fastifyIntegration>[0]>['shouldHandleError']>;

export const shouldHandleError: ShouldHandleError = (_error, request, reply) => {
  if (request.routeOptions?.url?.includes('/test-error-not-captured')) {
    return false;
  }

  if (request.routeOptions?.url?.includes('/test-error-ignored') && reply.statusCode === 500) {
    return false;
  }

  return true;
};
