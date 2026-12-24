import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  beforeSendTransaction: transactionEvent => {
    const op = transactionEvent.contexts.trace.op;
    if (op === 'pageload' || op === 'navigation') {
      // use whatever logic you want to set the name
      transactionEvent.transaction = 'customName';

      transactionEvent.transaction_info.source = 'route';
      transactionEvent.contexts.trace.data = {
        ...transactionEvent.contexts.trace.data,
        ['bugtrack.segment.name.source']: 'route',
      };
    }
    return transactionEvent;
  },
  tracesSampleRate: 1,
});
