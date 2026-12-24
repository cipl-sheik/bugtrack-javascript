import { Injectable } from '@nestjs/common';
import * as BugTrack from '@bugtrack/nestjs';

@Injectable()
export class AppService {
  testTransaction() {
    BugTrack.startSpan({ name: 'test-span' }, () => {
      BugTrack.startSpan({ name: 'child-span' }, () => {});
    });
  }

  testException(id: string) {
    throw new Error(`This is an exception with id ${id}`);
  }
}
