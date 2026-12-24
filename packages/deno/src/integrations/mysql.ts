import { mysqlIntegration } from '@bugtrack/server-utils';

/**
 * Traces queries made with `mysql`.
 *
 * @deprecated Use `mysqlIntegration` instead. This alias will be removed
 * in a future major.
 */
export const denoMysqlIntegration = mysqlIntegration;
