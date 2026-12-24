import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { BugTrackModule } from '@bugtrack/nestjs/setup';
import { AppController } from './app.controller';
import { ExampleWrappedGlobalFilter } from './example-global.filter';
import { ExampleModuleGlobalFilterRegisteredFirst } from './example-module-global-filter-registered-first/example.module';
import { ExampleModuleGlobalFilter } from './example-module-global-filter/example.module';
import { ExampleModuleLocalFilter } from './example-module-local-filter/example.module';
import { ExampleSpecificFilter } from './example-specific.filter';

@Module({
  imports: [
    ExampleModuleGlobalFilterRegisteredFirst,
    BugTrackModule.forRoot(),
    ExampleModuleGlobalFilter,
    ExampleModuleLocalFilter,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: ExampleWrappedGlobalFilter,
    },
    {
      provide: APP_FILTER,
      useClass: ExampleSpecificFilter,
    },
  ],
})
export class AppModule {}
