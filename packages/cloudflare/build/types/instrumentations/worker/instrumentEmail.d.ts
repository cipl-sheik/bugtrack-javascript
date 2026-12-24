import type { AnyExportedHandler } from '../../types';
import type { env as cloudflareEnv } from 'cloudflare:workers';
import type { CloudflareOptions } from '../../client';
import type { UncheckedMethod } from '../../wrapMethodWithBugTrack';
/**
 * Instruments an email handler for ExportedHandler (env/ctx come from args).
 */
export declare function instrumentExportedHandlerEmail<T extends AnyExportedHandler>(handler: T, optionsCallback: (env: typeof cloudflareEnv) => CloudflareOptions | undefined): void;
/**
 * Wraps the email method of a WorkerEntrypoint (options/context already available).
 */
export declare function wrapWorkerEntrypointEmail(email: UncheckedMethod, options: CloudflareOptions, context: ExecutionContext): UncheckedMethod;
//# sourceMappingURL=instrumentEmail.d.ts.map