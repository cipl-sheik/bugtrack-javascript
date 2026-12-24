import { Module } from '@nestjs/common';
import { BugTrackModule } from '@bugtrack/nestjs/setup';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [BugTrackModule.forRoot()],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
