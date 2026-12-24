import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import * as BugTrack from '@bugtrack/nestjs';
import { tap } from 'rxjs';

@Injectable()
export class AsyncInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    BugTrack.startSpan({ name: 'test-async-interceptor-span' }, () => {});
    return Promise.resolve(
      next.handle().pipe(
        tap(() => {
          BugTrack.startSpan({ name: 'test-async-interceptor-span-after-route' }, () => {});
        }),
      ),
    );
  }
}
