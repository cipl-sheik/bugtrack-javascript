import { postgresIntegration } from '@bugtrack/server-utils';

/**
 * Traces queries made with `pg` (node-postgres).
 *
 * @deprecated Use `postgresIntegration` instead. This alias will be
 * removed in a future major.
 */
export const denoPostgresIntegration = postgresIntegration;
