import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0.0',
  environment: 'test',
  transport: loggingTransport,
});

async function run(): Promise<void> {
  // only log attribute
  BugTrack.logger.info('log_before_any_scope', { log_attr: 'log_attr_1' }, {});

  BugTrack.getGlobalScope().setAttribute('global_scope_attr', true);

  BugTrack.getGlobalScope().setAttributes({ array_attr: [1, 2, 3] });

  // global scope, log attribute
  BugTrack.logger.info('log_after_global_scope', { log_attr: 'log_attr_2' }, {});

  BugTrack.withIsolationScope(() => {
    BugTrack.setAttribute('isolation_scope_1_attr', { value: 100, unit: 'millisecond' });

    // global scope, isolation scope, log attribute
    BugTrack.logger.info('log_with_isolation_scope', { log_attr: 'log_attr_3' }, {});

    BugTrack.withScope(scope => {
      scope.setAttribute('scope_attr', { value: 200, unit: 'millisecond' });

      // global scope, isolation scope, current scope attribute, log attribute
      BugTrack.logger.info('log_with_scope', { log_attr: 'log_attr_4' }, {});
    });

    BugTrack.withScope(scope2 => {
      scope2.setAttribute('scope_2_attr', { value: 300, unit: 'millisecond' });

      // global scope, isolation scope, current scope attribute, log attribute
      BugTrack.logger.info('log_with_scope_2', { log_attr: 'log_attr_5' }, {});
    });
  });
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
run();
