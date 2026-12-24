import { Controller, Get } from '@nestjs/common';
import * as BugTrack from '@bugtrack/nestjs';
import { ExampleException } from './example.exception';

@Controller('example-module')
export class ExampleController {
  constructor() {}

  @Get('/expected-exception')
  getCaughtException(): string {
    throw new ExampleException();
  }

  @Get('/unexpected-exception')
  getUncaughtException(): string {
    throw new Error(`This is an uncaught exception!`);
  }

  @Get('/transaction')
  testTransaction() {
    BugTrack.startSpan({ name: 'test-span' }, () => {
      BugTrack.startSpan({ name: 'child-span' }, () => {});
    });
  }
}
