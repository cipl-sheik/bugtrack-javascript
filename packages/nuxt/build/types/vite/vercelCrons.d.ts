import { type VercelCron } from '@bugtrack/bundler-plugins/core';
import type { NitroOptions } from 'nitropack/types';
/** Returns the cron jobs of `vercel.json` and of the Nitro config when the build runs on Vercel. */
export declare function collectVercelCrons(rootDir: string, nitroOptions: Pick<NitroOptions, 'vercel'>): VercelCron[];
//# sourceMappingURL=vercelCrons.d.ts.map