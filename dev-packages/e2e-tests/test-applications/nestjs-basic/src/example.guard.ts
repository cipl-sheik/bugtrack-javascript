import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import * as BugTrack from '@bugtrack/nestjs';

@Injectable()
export class ExampleGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    BugTrack.startSpan({ name: 'test-guard-span' }, () => {});
    return true;
  }
}
