import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { Cron, SchedulerRegistry } from '@nestjs/schedule';
import * as BugTrack from '@bugtrack/nestjs';
import { BugTrackCron, BugTrackTraced } from '@bugtrack/nestjs';

const monitorConfig = {
  schedule: {
    type: 'crontab',
    value: '* * * * *',
  },
} as const;

@Injectable()
export class AppService {
  constructor(private schedulerRegistry: SchedulerRegistry) {}

  testTransaction() {
    BugTrack.startSpan({ name: 'test-span' }, () => {
      BugTrack.startSpan({ name: 'child-span' }, () => {});
    });
  }

  testSpan() {
    // span that should not be a child span of the middleware span
    BugTrack.startSpan({ name: 'test-controller-span' }, () => {});
  }

  testException(id: string) {
    throw new Error(`This is an exception with id ${id}`);
  }

  testExpected400Exception(id: string) {
    throw new HttpException(`This is an expected 400 exception with id ${id}`, HttpStatus.BAD_REQUEST);
  }

  testExpected500Exception(id: string) {
    throw new HttpException(`This is an expected 500 exception with id ${id}`, HttpStatus.INTERNAL_SERVER_ERROR);
  }

  testExpectedRpcException(id: string) {
    throw new RpcException(`This is an expected RPC exception with id ${id}`);
  }

  @BugTrackTraced('wait and return a string')
  async wait() {
    await new Promise(resolve => setTimeout(resolve, 500));
    return 'test';
  }

  async testSpanDecoratorAsync() {
    return await this.wait();
  }

  @BugTrackTraced('return a string')
  getString(): { result: string } {
    return { result: 'test' };
  }

  @BugTrackTraced('return the function name')
  getFunctionName(): { result: string } {
    return { result: this.getFunctionName.name };
  }

  async testSpanDecoratorSync() {
    const returned = this.getString();
    // Will fail if getString() is async, because returned will be a Promise<>
    return returned.result;
  }

  /*
  Actual cron schedule differs from schedule defined in config because BugTrack
  only supports minute granularity, but we don't want to wait (worst case) a
  full minute for the tests to finish.
  */
  @Cron('*/5 * * * * *', { name: 'test-cron-job' })
  @BugTrackCron('test-cron-slug', monitorConfig)
  async testCron() {
    console.log('Test cron!');
  }

  /*
  Actual cron schedule differs from schedule defined in config because BugTrack
  only supports minute granularity, but we don't want to wait (worst case) a
  full minute for the tests to finish.
  */
  @Cron('*/5 * * * * *', { name: 'test-cron-error' })
  @BugTrackCron('test-cron-error-slug', monitorConfig)
  async testCronError() {
    throw new Error('Test error from cron job');
  }

  async killTestCron(job: string) {
    this.schedulerRegistry.deleteCronJob(job);
  }

  use() {
    console.log('Test use!');
  }

  transform() {
    console.log('Test transform!');
  }

  intercept() {
    console.log('Test intercept!');
  }

  canActivate() {
    console.log('Test canActivate!');
  }
}
