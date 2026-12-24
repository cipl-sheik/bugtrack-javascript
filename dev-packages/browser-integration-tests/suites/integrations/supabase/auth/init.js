import * as BugTrack from '@bugtrack/browser';
import { createClient } from '@supabase/supabase-js';

window.BugTrack = BugTrack;

const supabaseClient = createClient('https://test.supabase.co', 'test-key');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration(), BugTrack.supabaseIntegration({ supabaseClient })],
  tracesSampleRate: 1.0,
});

// Simulate authentication operations
async function performAuthenticationOperations() {
  await supabaseClient.auth.signInWithPassword({
    email: 'test@example.com',
    password: 'test-password',
  });

  await supabaseClient.auth.signOut();
}

performAuthenticationOperations();
