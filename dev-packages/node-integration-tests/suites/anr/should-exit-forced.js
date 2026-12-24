const BugTrack = require('@bugtrack/node');

function configureBugTrack() {
  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    release: '1.0',
    debug: true,
    integrations: [BugTrack.anrIntegration({ captureStackTrace: true })],
  });
}

async function main() {
  configureBugTrack();
  await new Promise(resolve => setTimeout(resolve, 1000));
  process.exit(0);
}

main();
