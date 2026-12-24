import { ArgumentsHost, Catch } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { BugTrackExceptionCaptured } from '@bugtrack/nestjs';

@Catch()
export class ExampleSuperFilter extends BaseExceptionFilter {
  @BugTrackExceptionCaptured()
  catch(exception: unknown, host: ArgumentsHost): void {
    super.catch(exception, host);
  }
}
