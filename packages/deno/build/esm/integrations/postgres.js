import { postgresIntegration } from "@bugtrack/server-utils";
// src/integrations/postgres.ts
/**
* Traces queries made with `pg` (node-postgres).
*
* @deprecated Use `postgresIntegration` instead. This alias will be
* removed in a future major.
*/
const denoPostgresIntegration = postgresIntegration;
export { denoPostgresIntegration };

//# sourceMappingURL=postgres.js.map