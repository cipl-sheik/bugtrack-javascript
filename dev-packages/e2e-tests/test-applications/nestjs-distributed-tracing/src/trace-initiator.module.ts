import { Module } from '@nestjs/common';
import { BugTrackModule } from '@bugtrack/nestjs/setup';
import { TraceInitiatorController } from './trace-initiator.controller';
import { TraceInitiatorService } from './trace-initiator.service';

@Module({
  imports: [BugTrackModule.forRoot()],
  controllers: [TraceInitiatorController],
  providers: [TraceInitiatorService],
})
export class TraceInitiatorModule {}
