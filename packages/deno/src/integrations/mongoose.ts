import { mongooseIntegration } from '@bugtrack/server-utils';

/**
 * Traces queries made with `mongoose`.
 *
 * @deprecated Use `mongooseIntegration` instead. This alias will be
 * removed in a future major.
 */
export const denoMongooseIntegration = mongooseIntegration;
