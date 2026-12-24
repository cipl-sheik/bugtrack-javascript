import { koaIntegration } from '@bugtrack/server-utils';

/**
 * Traces `koa` middleware and router layers.
 *
 * @deprecated Use `koaIntegration` instead. This alias will be removed
 * in a future major.
 */
export const denoKoaIntegration: typeof koaIntegration = koaIntegration;
