/* eslint-disable import/no-duplicates */

import * as BugTrack from '@bugtrack/browser';
// These need to be separate imports so they can be handled by our test runner
import { moduleMetadataIntegration } from '@bugtrack/browser';
import { rewriteFramesIntegration } from '@bugtrack/browser';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    moduleMetadataIntegration(),
    rewriteFramesIntegration({
      iteratee: frame => {
        return {
          ...frame,
          filename: 'bloop', // something that should completely mess with module metadata association
        };
      },
    }),
  ],
  beforeSend(event) {
    const moduleMetadataEntries = [];

    if (event.type === undefined) {
      try {
        event.exception.values.forEach(value => {
          value.stacktrace.frames.forEach(frame => {
            moduleMetadataEntries.push(frame.module_metadata);
          });
        });
      } catch {
        // noop
      }
    }

    event.extra = {
      ...event.extra,
      module_metadata_entries: moduleMetadataEntries,
    };

    return event;
  },
});
