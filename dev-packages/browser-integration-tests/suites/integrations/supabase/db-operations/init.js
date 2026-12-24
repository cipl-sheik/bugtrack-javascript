import * as BugTrack from '@bugtrack/browser';
import { createClient } from '@supabase/supabase-js';

window.BugTrack = BugTrack;

const supabaseClient = createClient('https://test.supabase.co', 'test-key');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration(), BugTrack.supabaseIntegration({ supabaseClient })],
  tracesSampleRate: 1.0,
});

// Simulate database operations
async function performDatabaseOperations() {
  try {
    await supabaseClient.from('todos').insert([{ title: 'Test Todo' }]);

    await supabaseClient.from('todos').select('*');

    // Trigger an error to capture the breadcrumbs
    throw new Error('Test Error');
  } catch (error) {
    BugTrack.captureException(error);
  }
}

performDatabaseOperations();
