import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { BugTrackGlobalFilter, BugTrackModule } from '@bugtrack/nestjs/setup';
import { AppController } from './app.controller.js';
import { AppGateway, EventsGateway } from './app.gateway.js';

@Module({
  imports: [BugTrackModule.forRoot()],
  controllers: [AppController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: BugTrackGlobalFilter,
    },
    AppGateway,
    EventsGateway,
  ],
})
export class AppModule {}
