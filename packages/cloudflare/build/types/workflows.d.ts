import type { WorkflowEntrypoint } from 'cloudflare:workers';
import type { DefaultEnv, ResolveEnv, StrictCloudflareOptions } from './types';
/**
 * Hashes a string to a UUID using SHA-1.
 */
export declare function deterministicTraceIdFromInstanceId(instanceId: string): Promise<string>;
/**
 * Instruments a Cloudflare Workflow class with BugTrack.
 *
 * @example
 * ```typescript
 * const InstrumentedWorkflow = instrumentWorkflowWithBugTrack(
 *   (env) => ({ dsn: env.BUGTRACK_DSN }),
 *   MyWorkflowClass
 * );
 *
 * export default InstrumentedWorkflow;
 * ```
 *
 * @param optionsCallback - Function that returns BugTrack options to initialize BugTrack
 * @param WorkflowClass - The workflow class to instrument
 * @returns Instrumented workflow class with the same interface
 */
export declare function instrumentWorkflowWithBugTrack<E = DefaultEnv, // Environment type
P = unknown, // Payload type
T extends WorkflowEntrypoint<any, any> = WorkflowEntrypoint<E, P>, // WorkflowEntrypoint type
C extends new (ctx: ExecutionContext, env: any) => WorkflowEntrypoint<any, any> = new (ctx: ExecutionContext, env: any) => T, // Constructor type of the WorkflowEntrypoint class
O = unknown>(optionsCallback: (env: ResolveEnv<C, E>) => StrictCloudflareOptions<O>, WorkFlowClass: C): C;
//# sourceMappingURL=workflows.d.ts.map