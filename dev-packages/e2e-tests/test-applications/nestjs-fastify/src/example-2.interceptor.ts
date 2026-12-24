import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import * as BugTrack from '@bugtrack/nestjs';

@Injectable()
export class ExampleInterceptor2 implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    BugTrack.startSpan({ name: 'test-interceptor-span-2' }, () => {});
    return next.handle().pipe();
  }
}
