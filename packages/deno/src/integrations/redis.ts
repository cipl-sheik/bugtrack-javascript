import { redisIntegration } from '@bugtrack/server-utils';

/**
 * @deprecated Use `redisIntegration` instead.
 */
export const denoRedisIntegration: typeof redisIntegration = redisIntegration;
