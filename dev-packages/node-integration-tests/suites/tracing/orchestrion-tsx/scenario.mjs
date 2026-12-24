import * as BugTrack from '@bugtrack/node';
import { tracingChannel } from 'node:diagnostics_channel';

BugTrack.init({ tracesSampleRate: 0 });

let loads = 0;
let injections = 0;
BugTrack.getClient().on('orchestrion.module-injected', moduleName => {
  if (moduleName === 'dataloader') {
    injections++;
  }
});
tracingChannel('orchestrion:dataloader:load').start.subscribe(() => {
  loads++;
});

const { default: DataLoader } = await import(
  `${import.meta.resolve('dataloader')}${process.argv[2] ?? '?instrumentation-test'}`
);
const value = await new DataLoader(async keys => keys).load('real-key');
await BugTrack.close(1000);
process.stdout.write(JSON.stringify([{ value, loads, injections }]));
