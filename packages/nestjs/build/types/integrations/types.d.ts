import type { Observable } from '../observable';
interface FastifyRequest {
    routeOptions?: {
        url?: string;
    };
    method?: string;
}
interface ExpressRequest {
    route?: {
        path?: string;
    };
    method?: string;
}
export interface MinimalNestJsExecutionContext {
    getType: () => string;
    switchToHttp: () => {
        getRequest: () => FastifyRequest | ExpressRequest;
    };
    _bugtrackInterceptorInstrumented?: boolean;
}
export interface NestJsErrorFilter {
    catch(exception: any, host: any): void;
}
export interface MinimalNestJsApp {
    useGlobalFilters: (arg0: NestJsErrorFilter) => void;
    useGlobalInterceptors: (interceptor: {
        intercept: (context: MinimalNestJsExecutionContext, next: {
            handle: () => any;
        }) => any;
    }) => void;
}
/**
 * A NestJS call handler. Used in interceptors to start the route execution.
 */
export interface CallHandler {
    handle(...args: any[]): Observable<any>;
}
/**
 * Represents an injectable target class in NestJS.
 */
export interface InjectableTarget {
    name?: string;
    bugtrackPatchedInjectable?: boolean;
    __BUGTRACK_INTERNAL__?: boolean;
    prototype: {
        use?: (req: unknown, res: unknown, next: () => void, ...args: any[]) => void;
        canActivate?: (...args: any[]) => boolean | Promise<boolean> | Observable<boolean>;
        transform?: (...args: any[]) => any;
        intercept?: (context: unknown, next: CallHandler, ...args: any[]) => Observable<any>;
    };
}
/**
 * Represents a target class in NestJS annotated with @Catch.
 */
export interface CatchTarget {
    name?: string;
    bugtrackPatchedCatch?: boolean;
    __BUGTRACK_INTERNAL__?: boolean;
    prototype: {
        catch?: (...args: any[]) => any;
    };
}
/**
 * Represents a target method in NestJS annotated with @OnEvent.
 */
export interface OnEventTarget {
    name: string;
    __BUGTRACK_INTERNAL__?: boolean;
}
/**
 * Represents a target method in NestJS annotated with @Cron, @Interval, or @Timeout.
 */
export interface ScheduleDecoratorTarget {
    name: string;
    __BUGTRACK_INTERNAL__?: boolean;
}
/**
 * Represents a target class in NestJS annotated with @Processor (BullMQ).
 */
export interface ProcessorDecoratorTarget {
    name: string;
    __BUGTRACK_INTERNAL__?: boolean;
    prototype: {
        process?: (...args: any[]) => Promise<any>;
    };
}
/**
 * Represents an express NextFunction.
 */
export type NextFunction = (err?: any) => void;
export {};
//# sourceMappingURL=types.d.ts.map