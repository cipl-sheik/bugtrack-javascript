import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import * as BugTrack from '@bugtrack/nestjs';
import { tap } from 'rxjs';

@Injectable()
export class ExampleInterceptor1 implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    BugTrack.startSpan({ name: 'test-interceptor-span-1' }, () => {});
    return next.handle().pipe(
      tap(() => {
        BugTrack.startSpan({ name: 'test-interceptor-span-after-route' }, () => {});
      }),
    );
  }
}
