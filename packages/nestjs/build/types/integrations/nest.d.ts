import type { NestCronMonitoringOptions } from './cron-monitoring';
export type NestIntegrationOptions = NestCronMonitoringOptions;
/**
 * Adds tracing for NestJS apps (`@nestjs/core` v8–v12), including scheduled jobs (`@nestjs/schedule`), events
 * (`@nestjs/event-emitter`) and queues (`@nestjs/bullmq`).
 *
 * Also reports the errors in HTTP and microservice (`@nestjs/microservices` v8–v12) handlers that no exception filter of
 * the app handles, except Nest's own exceptions (`HttpException`, `RpcException`) and errors with a 4xx response.
 */
export declare const nestIntegration: (options?: NestCronMonitoringOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Nest";
};
//# sourceMappingURL=nest.d.ts.map