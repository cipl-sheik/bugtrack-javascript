import type { ConnectorName } from 'db0';
import type { Nitro, NitroConfig } from 'nitropack/types';
import type { BugTrackNuxtModuleOptions } from '../common/types';
/**
 * Sets up the database instrumentation.
 */
export declare function addDatabaseInstrumentation(nitro: NitroConfig, isLegacyNitro: boolean, moduleOptions?: BugTrackNuxtModuleOptions): void;
/**
 * Leaves the databases with the given db0 connector out of the database instrumentation of this Nitro build.
 */
export declare function skipDatabaseInstrumentation(nitro: Nitro, connector: ConnectorName): void;
//# sourceMappingURL=databaseConfig.d.ts.map